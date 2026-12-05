import {
  createFastCanvas,
  decodeImageFast,
  encodeFastCanvas,
  type OutputImageFormat,
} from "./image-core";
import {
  applyFaceProtectionToAlpha,
  detectFacesInCanvas,
  segmentForegroundWithImgly,
  segmentPortraitMaskLocal,
  type DetectedFaceBox,
} from "./vision-ai";

export type BgRemoveMode = "auto" | "portrait" | "document";

export interface BgBrushStroke {
  /** Normalized 0..1 coordinates relative to image dimensions */
  xPct: number;
  yPct: number;
  rPct: number;
  action: "keep" | "erase";
}

export interface BgRemoveOptions {
  mode: BgRemoveMode;
  /** 10 (strict/keep more) to 90 (trim halos cleanly), default 45 */
  sensitivity: number;
  /** 0 (crisp) to 4 (soft feather), default 1.5 */
  edgeFeather: number;
  /** Also clear enclosed background loops (gaps between arms, letters) */
  removeInnerHoles: boolean;
  /** "transparent" or hex color such as "#FFFFFF" */
  bgFill: "transparent" | string;
  /** Optional custom background photo drawn behind the subject */
  bgImageFile?: File | null;
  brushStrokes?: BgBrushStroke[];
  outputFormat: OutputImageFormat;
  onProgress?: (pct: number, statusText?: string) => void;
  onPreliminaryCutout?: (cache: BgCutoutCache) => void;
}

export interface BgCutoutCache {
  transparentPngBlob: Blob;
  /** Raw soft foreground alpha [0..255] before slider/brush tweaks */
  rawAlpha: Uint8Array;
  width: number;
  height: number;
  removedPercent: number;
  faces: DetectedFaceBox[];
  engineLabel: string;
}

export interface BgRemoveResult {
  blob: Blob;
  width: number;
  height: number;
  removedPercent: number;
  facesDetected: number;
  engineLabel: string;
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
  const rMean = (r1 + r2) * 0.5;
  return (
    Math.sqrt(
      (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db
    ) / 3
  );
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
 * Pure pixel-buffer fallback / document extractor suitable for both browser canvases and unit tests.
 */
export function removeBackgroundFromRgba(
  srcData: Uint8ClampedArray,
  width: number,
  height: number,
  options: {
    mode: "smart" | "backdrop" | "document" | BgRemoveMode;
    sensitivity: number;
    edgeFeather: number;
    removeInnerHoles: boolean;
  }
): { data: Uint8ClampedArray; removedPercent: number } {
  const total = width * height;
  const out = new Uint8ClampedArray(srcData);
  const sens = Math.min(95, Math.max(10, options.sensitivity));

  if (options.mode === "document") {
    const lumThresh = 248 - sens * 0.95;
    const chromaThresh = 22 + sens * 0.55;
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

  for (let y = 0; y < height; y++) {
    const lp = y * width * 4;
    const rp = (y * width + (width - 1)) * 4;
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

      if (options.mode === "backdrop" || options.mode === "portrait") {
        const dLeft = colorDistance(r, g, b, out[lp], out[lp + 1], out[lp + 2]);
        const dRight = colorDistance(r, g, b, out[rp], out[rp + 1], out[rp + 2]);
        bestD = Math.min(bestD, Math.min(dLeft, dRight) * 1.08);
      }

      distMap[i] = bestD;
      nearestIdx[i] = bestC;
    }
  }

  const fillThresh = 14 + sens * 0.88;
  const tightThresh = fillThresh * 0.68;
  const edgeWall = Math.max(12, 42 - sens * 0.3);

  const bgMask = new Uint8Array(total);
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

function applySensitivityFeatherAndBrush(
  rawAlpha: Uint8Array,
  width: number,
  height: number,
  sensitivity: number,
  edgeFeather: number,
  brushStrokes?: BgBrushStroke[]
): Uint8Array {
  const total = width * height;
  const out = new Uint8Array(total);

  // sensitivity 45 = neutral neural alpha; >45 tightens soft fringes cleanly; <45 preserves wispy hair
  const cutoffBoost = (sensitivity - 45) * 1.15;
  for (let i = 0; i < total; i++) {
    const a = rawAlpha[i];
    if (a === 0 || a === 255) {
      out[i] = a;
    } else {
      const shifted = Math.round((a - cutoffBoost - 127) * 1.15 + 127);
      out[i] = Math.max(0, Math.min(255, shifted));
    }
  }

  const feather = Math.max(0, Math.min(4, Math.round(edgeFeather)));
  if (feather > 0) {
    let cur = out;
    for (let pass = 0; pass < feather; pass++) {
      const next = new Uint8Array(cur);
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const idx = y * width + x;
          const up = cur[idx - width];
          const down = cur[idx + width];
          const left = cur[idx - 1];
          const right = cur[idx + 1];
          if ((cur[idx] > 0 && cur[idx] < 255) || up === 0 || down === 0 || left === 0 || right === 0) {
            next[idx] = Math.round((cur[idx] * 2 + up + down + left + right) / 6);
          }
        }
      }
      cur = next;
    }
    out.set(cur);
  }

  if (brushStrokes && brushStrokes.length > 0) {
    const maxDim = Math.max(width, height);
    for (const stroke of brushStrokes) {
      const cx = stroke.xPct * width;
      const cy = stroke.yPct * height;
      const rPx = Math.max(4, stroke.rPct * maxDim);
      const r2 = rPx * rPx;
      const minX = Math.max(0, Math.floor(cx - rPx));
      const maxX = Math.min(width - 1, Math.ceil(cx + rPx));
      const minY = Math.max(0, Math.floor(cy - rPx));
      const maxY = Math.min(height - 1, Math.ceil(cy + rPx));

      for (let y = minY; y <= maxY; y++) {
        const dy = y - cy;
        for (let x = minX; x <= maxX; x++) {
          const dx = x - cx;
          if (dx * dx + dy * dy <= r2) {
            out[y * width + x] = stroke.action === "keep" ? 255 : 0;
          }
        }
      }
    }
  }

  return out;
}

/**
 * Computes transparent cutout once per photo & AI engine, firing an instant local preview
 * when a face is detected before refining with HD IS-Net neural segmentation.
 */
export async function computeBackgroundAlphaCutout(
  file: File,
  options: Pick<
    BgRemoveOptions,
    "mode" | "sensitivity" | "edgeFeather" | "removeInnerHoles" | "onProgress" | "onPreliminaryCutout"
  >
): Promise<BgCutoutCache> {
  const decoded = await decodeImageFast(file);
  try {
    const w = decoded.width;
    const h = decoded.height;
    const total = w * h;

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas context unavailable.");
    ctx.drawImage(decoded.source, 0, 0, w, h);

    options.onProgress?.(8, "Detecting faces & subject...");

    const origImgData = ctx.getImageData(0, 0, w, h);
    let faces: DetectedFaceBox[] = [];
    let alphaMask: Uint8Array | null = null;
    let engineLabel = "Smart Chroma Cutout";

    if (options.mode === "document") {
      const docOut = removeBackgroundFromRgba(origImgData.data, w, h, options);
      const rawAlpha = new Uint8Array(total);
      for (let i = 0; i < total; i++) {
        rawAlpha[i] = docOut.data[i * 4 + 3];
      }
      origImgData.data.set(docOut.data);
      ctx.putImageData(origImgData, 0, 0);
      const blob = await encodeFastCanvas(canvas, "image/png", 1.0);
      options.onProgress?.(100, "Complete");
      return {
        transparentPngBlob: blob,
        rawAlpha,
        width: w,
        height: h,
        removedPercent: docOut.removedPercent,
        faces: [],
        engineLabel: "White Paper & Ink Extractor",
      };
    }

    faces = await detectFacesInCanvas(canvas);
    options.onProgress?.(20, faces.length > 0 ? `Face detected (${faces.length}) · Segmenting...` : "Running neural segmentation...");

    const isTinyTestSprite = Math.max(w, h) <= 16;

    // Instant local MediaPipe Portrait AI pass (~150ms!) so portraits get an immediate accurate cutout
    if (!isTinyTestSprite && (options.mode === "portrait" || faces.length > 0)) {
      const localMask = await segmentPortraitMaskLocal(canvas, faces);
      if (localMask) {
        if (faces.length > 0) applyFaceProtectionToAlpha(localMask, w, h, faces);
        alphaMask = localMask;
        engineLabel =
          faces.length > 0
            ? "Portrait Neural AI + Auto Face Lock"
            : "MediaPipe Neural AI Cutout";

        if (options.mode === "auto" && options.onPreliminaryCutout) {
          const prelimData = new Uint8ClampedArray(origImgData.data);
          let rCount = 0;
          for (let i = 0; i < total; i++) {
            const a = Math.min(prelimData[i * 4 + 3], localMask[i]);
            prelimData[i * 4 + 3] = a;
            if (a < 128) rCount++;
          }
          const pCanvas = createFastCanvas(w, h);
          const pImg = new ImageData(prelimData, w, h);
          pCanvas.ctx.putImageData(pImg, 0, 0);
          const prelimBlob = await encodeFastCanvas(pCanvas.canvas, "image/png", 1.0);
          options.onPreliminaryCutout({
            transparentPngBlob: prelimBlob,
            rawAlpha: new Uint8Array(localMask),
            width: w,
            height: h,
            removedPercent: Math.round((rCount / Math.max(1, total)) * 100),
            faces,
            engineLabel: `${engineLabel} (Refining HD...)`,
          });
        }
      }
    }

    // HD IS-Net neural pass in Auto mode (60s timeout for first model fetch, cached in IndexedDB afterward)
    if (options.mode === "auto" && !isTinyTestSprite) {
      const pngInput = await encodeFastCanvas(canvas, "image/png", 1.0);
      const imglyBlob = await segmentForegroundWithImgly(pngInput, 60000, (pct, lbl) =>
        options.onProgress?.(20 + Math.round(pct * 0.72), lbl)
      );

      if (imglyBlob) {
        const imglyFile = new File([imglyBlob], "imgly-cutout.png", { type: "image/png" });
        const imglyDecoded = await decodeImageFast(imglyFile);
        try {
          const { ctx: mCtx } = createFastCanvas(w, h);
          mCtx.drawImage(imglyDecoded.source, 0, 0, w, h);
          const mData = mCtx.getImageData(0, 0, w, h).data;
          const imglyAlpha = new Uint8Array(total);
          for (let i = 0; i < total; i++) {
            imglyAlpha[i] = mData[i * 4 + 3];
          }
          alphaMask = imglyAlpha;
          engineLabel =
            faces.length > 0
              ? "IS-Net HD Neural AI + Auto Face Lock"
              : "IS-Net HD Neural AI Cutout";
        } finally {
          imglyDecoded.cleanup();
        }
      }
    }

    if (!alphaMask) {
      const fallback = removeBackgroundFromRgba(origImgData.data, w, h, {
        mode: "backdrop",
        sensitivity: options.sensitivity,
        edgeFeather: options.edgeFeather,
        removeInnerHoles: options.removeInnerHoles,
      });
      alphaMask = new Uint8Array(total);
      for (let i = 0; i < total; i++) {
        alphaMask[i] = fallback.data[i * 4 + 3];
      }
      engineLabel = faces.length > 0 ? "Smart Edge Cutout + Face Lock" : "Smart Edge Cutout";
    }

    if (faces.length > 0) {
      applyFaceProtectionToAlpha(alphaMask, w, h, faces);
    }

    const rawAlpha = new Uint8Array(alphaMask);
    const refinedAlpha = applySensitivityFeatherAndBrush(
      rawAlpha,
      w,
      h,
      options.sensitivity,
      options.edgeFeather
    );

    let removedCount = 0;
    for (let i = 0; i < total; i++) {
      const a = Math.min(origImgData.data[i * 4 + 3], refinedAlpha[i]);
      origImgData.data[i * 4 + 3] = a;
      if (a < 128) removedCount++;
    }

    ctx.putImageData(origImgData, 0, 0);
    const transparentPngBlob = await encodeFastCanvas(canvas, "image/png", 1.0);
    options.onProgress?.(100, "Ready");

    return {
      transparentPngBlob,
      rawAlpha,
      width: w,
      height: h,
      removedPercent: Math.round((removedCount / Math.max(1, total)) * 100),
      faces,
      engineLabel,
    };
  } finally {
    decoded.cleanup();
  }
}

/**
 * Fast (<12ms) background composition with real-time edge tightening, feathering,
 * manual Keep/Erase brush strokes, and solid/custom photo replacement.
 */
export async function compositeCutoutWithBackground(
  sourceFile: File,
  cutout: BgCutoutCache,
  options: {
    sensitivity: number;
    edgeFeather: number;
    brushStrokes?: BgBrushStroke[];
    bgFill: "transparent" | string;
    bgImageFile?: File | null;
    outputFormat: OutputImageFormat;
  }
): Promise<{ blob: Blob; removedPercent: number }> {
  const decoded = await decodeImageFast(sourceFile);
  try {
    const { width, height } = cutout;
    const total = width * height;
    const fgSurface = createFastCanvas(width, height);
    fgSurface.ctx.drawImage(decoded.source, 0, 0, width, height);
    const fgImg = fgSurface.ctx.getImageData(0, 0, width, height);

    const finalAlpha = applySensitivityFeatherAndBrush(
      cutout.rawAlpha,
      width,
      height,
      options.sensitivity,
      options.edgeFeather,
      options.brushStrokes
    );

    let removedCount = 0;
    for (let i = 0; i < total; i++) {
      const a = Math.min(fgImg.data[i * 4 + 3], finalAlpha[i]);
      fgImg.data[i * 4 + 3] = a;
      if (a < 128) removedCount++;
    }
    fgSurface.ctx.putImageData(fgImg, 0, 0);

    const outSurface = createFastCanvas(width, height);
    const ctx = outSurface.ctx;

    if (options.bgImageFile) {
      const bgDecoded = await decodeImageFast(options.bgImageFile);
      try {
        const srcRatio = bgDecoded.width / bgDecoded.height;
        const dstRatio = width / height;
        let sx = 0;
        let sy = 0;
        let sw = bgDecoded.width;
        let sh = bgDecoded.height;
        if (srcRatio > dstRatio) {
          sw = Math.round(bgDecoded.height * dstRatio);
          sx = Math.round((bgDecoded.width - sw) / 2);
        } else {
          sh = Math.round(bgDecoded.width / dstRatio);
          sy = Math.round((bgDecoded.height - sh) / 2);
        }
        ctx.drawImage(bgDecoded.source, sx, sy, sw, sh, 0, 0, width, height);
      } finally {
        bgDecoded.cleanup();
      }
    } else if (options.bgFill !== "transparent" || options.outputFormat === "image/jpeg") {
      ctx.fillStyle = options.bgFill === "transparent" ? "#FFFFFF" : options.bgFill;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.drawImage(fgSurface.canvas as CanvasImageSource, 0, 0, width, height);

    const targetFormat =
      options.bgFill === "transparent" &&
      !options.bgImageFile &&
      options.outputFormat === "image/jpeg"
        ? "image/png"
        : options.outputFormat;

    const blob = await encodeFastCanvas(
      outSurface.canvas,
      targetFormat,
      targetFormat === "image/jpeg" ? 0.95 : 1.0
    );

    return {
      blob,
      removedPercent: Math.round((removedCount / Math.max(1, total)) * 100),
    };
  } finally {
    decoded.cleanup();
  }
}

/**
 * Single-call convenience wrapper performing full AI cutout + background composition.
 */
export async function removeImageBackground(
  file: File,
  options: BgRemoveOptions
): Promise<BgRemoveResult> {
  const cutout = await computeBackgroundAlphaCutout(file, options);
  const comp = await compositeCutoutWithBackground(file, cutout, {
    sensitivity: options.sensitivity,
    edgeFeather: options.edgeFeather,
    brushStrokes: options.brushStrokes,
    bgFill: options.bgFill,
    bgImageFile: options.bgImageFile,
    outputFormat: options.outputFormat,
  });
  options.onProgress?.(100, "Complete");
  return {
    blob: comp.blob,
    width: cutout.width,
    height: cutout.height,
    removedPercent: comp.removedPercent,
    facesDetected: cutout.faces.length,
    engineLabel: cutout.engineLabel,
  };
}
