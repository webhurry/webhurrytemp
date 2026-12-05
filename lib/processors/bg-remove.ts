import {
  createFastCanvas,
  decodeImageFast,
  encodeFastCanvas,
  type OutputImageFormat,
} from "./image-core";

export type BgRemoveMode = "smart" | "backdrop" | "document";

export interface BgRemoveOptions {
  mode: BgRemoveMode;
  /** 10 (strict) to 90 (aggressive), default 45 */
  sensitivity: number;
  /** 0 (crisp) to 4 (soft feather), default 1.5 */
  edgeFeather: number;
  /** Also clear enclosed background loops (gaps between arms, letters) */
  removeInnerHoles: boolean;
  /** "transparent" or hex color such as "#FFFFFF" */
  bgFill: "transparent" | string;
  outputFormat: OutputImageFormat;
}

export interface BgRemoveResult {
  blob: Blob;
  width: number;
  height: number;
  removedPercent: number;
}

interface ColorCentroid {
  r: number;
  g: number;
  b: number;
}

function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  // Red-mean perceptual Euclidean weighting
  const rMean = (r1 + r2) * 0.5;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db
  ) / 3;
}

function extractBorderCentroids(
  data: Uint8ClampedArray,
  w: number,
  h: number
): ColorCentroid[] {
  const border = Math.max(2, Math.min(12, Math.round(Math.min(w, h) * 0.03)));
  const buckets = new Map<
    number,
    { rSum: number; gSum: number; bSum: number; count: number }
  >();

  const addSample = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    if (data[idx + 3] < 20) return;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const existing = buckets.get(key);
    if (existing) {
      existing.rSum += r;
      existing.gSum += g;
      existing.bSum += b;
      existing.count += 1;
    } else {
      buckets.set(key, { rSum: r, gSum: g, bSum: b, count: 1 });
    }
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x < border || x >= w - border || y < border || y >= h - border) {
        addSample(x, y);
      }
    }
  }

  const sorted = Array.from(buckets.values()).sort((a, b) => b.count - a.count);
  const centroids: ColorCentroid[] = [];
  for (const bucket of sorted) {
    const c: ColorCentroid = {
      r: bucket.rSum / bucket.count,
      g: bucket.gSum / bucket.count,
      b: bucket.bSum / bucket.count,
    };
    const isNearExisting = centroids.some(
      (prev) => colorDistance(prev.r, prev.g, prev.b, c.r, c.g, c.b) < 18
    );
    if (!isNearExisting) {
      centroids.push(c);
      if (centroids.length >= 6) break;
    }
  }

  if (centroids.length === 0) {
    centroids.push({ r: 255, g: 255, b: 255 });
  }
  return centroids;
}

/**
 * Pure pixel-buffer background remover suitable for both browser canvases and unit tests.
 * Modifies a copy of the pixel buffer and returns alpha-matted RGBA bytes + removed ratio.
 */
export function removeBackgroundFromRgba(
  srcData: Uint8ClampedArray,
  width: number,
  height: number,
  options: Pick<
    BgRemoveOptions,
    "mode" | "sensitivity" | "edgeFeather" | "removeInnerHoles"
  >
): { data: Uint8ClampedArray; removedPercent: number } {
  const total = width * height;
  const out = new Uint8ClampedArray(srcData);
  const sens = Math.min(95, Math.max(10, options.sensitivity));

  if (options.mode === "document") {
    const lumThresh = 248 - sens * 0.95; // ~153..238
    const chromaThresh = 22 + sens * 0.55; // ~27..74
    let removed = 0;
    for (let i = 0; i < total; i++) {
      const p = i * 4;
      const r = out[p];
      const g = out[p + 1];
      const b = out[p + 2];
      const a = out[p + 3];
      if (a === 0) {
        removed++;
        continue;
      }
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const chroma = maxC - minC;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      if (lum >= lumThresh && chroma <= chromaThresh) {
        const lumRatio = Math.min(1, (lum - lumThresh) / 28);
        const nextAlpha = Math.round(a * (1 - lumRatio));
        out[p + 3] = nextAlpha;
        if (nextAlpha < 128) removed++;
      }
    }
    return {
      data: out,
      removedPercent: Math.round((removed / Math.max(1, total)) * 100),
    };
  }

  const centroids = extractBorderCentroids(out, width, height);

  // Precompute grayscale luminance and Sobel edge magnitude
  const luma = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    luma[i] = 0.299 * out[p] + 0.587 * out[p + 1] + 0.114 * out[p + 2];
  }

  const grad = new Float32Array(total);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const gx =
        -luma[idx - width - 1] +
        luma[idx - width + 1] -
        2 * luma[idx - 1] +
        2 * luma[idx + 1] -
        luma[idx + width - 1] +
        luma[idx + width + 1];
      const gy =
        -luma[idx - width - 1] -
        2 * luma[idx - width] -
        luma[idx - width + 1] +
        luma[idx + width - 1] +
        2 * luma[idx + width] +
        luma[idx + width + 1];
      grad[idx] = Math.sqrt(gx * gx + gy * gy) * 0.25;
    }
  }

  const distMap = new Float32Array(total);
  const nearestIdx = new Uint8Array(total);
  const rowLeft = new Uint32Array(height);
  const rowRight = new Uint32Array(height);
  for (let y = 0; y < height; y++) {
    rowLeft[y] = y * width * 4;
    rowRight[y] = (y * width + (width - 1)) * 4;
  }

  for (let y = 0; y < height; y++) {
    const lp = rowLeft[y];
    const rp = rowRight[y];
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const p = i * 4;
      if (out[p + 3] < 16) {
        distMap[i] = 0;
        continue;
      }
      const r = out[p];
      const g = out[p + 1];
      const b = out[p + 2];

      let bestD = Infinity;
      let bestC = 0;
      for (let c = 0; c < centroids.length; c++) {
        const d = colorDistance(r, g, b, centroids[c].r, centroids[c].g, centroids[c].b);
        if (d < bestD) {
          bestD = d;
          bestC = c;
        }
      }

      if (options.mode === "backdrop") {
        // Also measure against left/right scanline edge pixels to handle uneven studio lighting
        const dLeft = colorDistance(r, g, b, out[lp], out[lp + 1], out[lp + 2]);
        const dRight = colorDistance(r, g, b, out[rp], out[rp + 1], out[rp + 2]);
        bestD = Math.min(bestD, Math.min(dLeft, dRight) * 1.08);
      }

      distMap[i] = bestD;
      nearestIdx[i] = bestC;
    }
  }

  const fillThresh = 14 + sens * 0.88; // ~23..98
  const tightThresh = fillThresh * 0.68;
  const edgeWall = Math.max(12, 42 - sens * 0.3);

  const bgMask = new Uint8Array(total); // 1 = background, 0 = foreground
  const queue = new Uint32Array(total);
  let head = 0;
  let tail = 0;

  const tryEnqueueSeed = (x: number, y: number) => {
    const idx = y * width + x;
    if (bgMask[idx] === 1) return;
    if (distMap[idx] <= fillThresh * 1.15) {
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryEnqueueSeed(x, 0);
    if (height > 1) tryEnqueueSeed(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    tryEnqueueSeed(0, y);
    if (width > 1) tryEnqueueSeed(width - 1, y);
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % width;
    const cy = (cur - cx) / width;

    const visit = (nx: number, ny: number) => {
      const nIdx = ny * width + nx;
      if (bgMask[nIdx] === 1) return;
      const d = distMap[nIdx];
      if (d <= tightThresh || (d <= fillThresh && grad[nIdx] < edgeWall)) {
        bgMask[nIdx] = 1;
        queue[tail++] = nIdx;
      }
    };

    if (cx > 0) visit(cx - 1, cy);
    if (cx < width - 1) visit(cx + 1, cy);
    if (cy > 0) visit(cx, cy - 1);
    if (cy < height - 1) visit(cx, cy + 1);
  }

  if (options.removeInnerHoles) {
    const holeThresh = tightThresh * 0.85;
    for (let i = 0; i < total; i++) {
      if (bgMask[i] === 0 && distMap[i] <= holeThresh && grad[i] < edgeWall * 0.8) {
        bgMask[i] = 1;
      }
    }
  }

  // Soft edge feathering + background halo decontamination along foreground boundary
  const feather = Math.max(0, Math.min(4, options.edgeFeather));
  const alphaOut = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    alphaOut[i] = bgMask[i] === 1 ? 0 : out[i * 4 + 3];
  }

  if (feather > 0) {
    const passes = Math.max(1, Math.round(feather));
    let srcAlpha = alphaOut;
    for (let pass = 0; pass < passes; pass++) {
      const nextAlpha = new Uint8Array(srcAlpha);
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const idx = y * width + x;
          if (bgMask[idx] === 1) continue;
          const up = srcAlpha[idx - width];
          const down = srcAlpha[idx + width];
          const left = srcAlpha[idx - 1];
          const right = srcAlpha[idx + 1];
          if (up === 0 || down === 0 || left === 0 || right === 0) {
            const avg = Math.round((srcAlpha[idx] * 2 + up + down + left + right) / 6);
            nextAlpha[idx] = Math.min(srcAlpha[idx], avg);
          }
        }
      }
      srcAlpha = nextAlpha;
    }
    alphaOut.set(srcAlpha);
  }

  let removedCount = 0;
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const a = alphaOut[i];
    out[p + 3] = a;
    if (a < 128) removedCount++;

    // Gentle color decontamination on semi-transparent boundary pixels to avoid background halos
    if (a > 0 && a < 225) {
      const bgC = centroids[nearestIdx[i]];
      const alphaNorm = Math.max(0.25, a / 255);
      out[p] = Math.max(0, Math.min(255, Math.round((out[p] - (1 - alphaNorm) * bgC.r) / alphaNorm)));
      out[p + 1] = Math.max(0, Math.min(255, Math.round((out[p + 1] - (1 - alphaNorm) * bgC.g) / alphaNorm)));
      out[p + 2] = Math.max(0, Math.min(255, Math.round((out[p + 2] - (1 - alphaNorm) * bgC.b) / alphaNorm)));
    }
  }

  return {
    data: out,
    removedPercent: Math.round((removedCount / Math.max(1, total)) * 100),
  };
}

export async function removeImageBackground(
  file: File,
  options: BgRemoveOptions
): Promise<BgRemoveResult> {
  const decoded = await decodeImageFast(file);
  try {
    const w = decoded.width;
    const h = decoded.height;
    const { canvas, ctx } = createFastCanvas(w, h);
    ctx.drawImage(decoded.source, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const processed = removeBackgroundFromRgba(imgData.data, w, h, options);
    imgData.data.set(processed.data);
    ctx.putImageData(imgData, 0, 0);

    const needsSolidFill =
      options.bgFill !== "transparent" || options.outputFormat === "image/jpeg";

    if (needsSolidFill) {
      const fillHex = options.bgFill === "transparent" ? "#FFFFFF" : options.bgFill;
      const outSurface = createFastCanvas(w, h);
      outSurface.ctx.fillStyle = fillHex;
      outSurface.ctx.fillRect(0, 0, w, h);
      outSurface.ctx.drawImage(canvas as CanvasImageSource, 0, 0, w, h);
      const blob = await encodeFastCanvas(
        outSurface.canvas,
        options.outputFormat,
        options.outputFormat === "image/jpeg" ? 0.94 : 1.0
      );
      return { blob, width: w, height: h, removedPercent: processed.removedPercent };
    }

    const blob = await encodeFastCanvas(canvas, options.outputFormat, 1.0);
    return { blob, width: w, height: h, removedPercent: processed.removedPercent };
  } finally {
    decoded.cleanup();
  }
}
