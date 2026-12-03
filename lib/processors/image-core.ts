import { createPdfFromImages } from "./pdf-core";

export type OutputImageFormat = "image/jpeg" | "image/png" | "image/webp";

export function mmToPixels(mm: number, dpi: number): number {
  return Math.max(1, Math.round((mm / 25.4) * dpi));
}

export function inchesToPixels(inches: number, dpi: number): number {
  return Math.max(1, Math.round(inches * dpi));
}

export function calculateAspectDimensions(
  srcWidth: number,
  srcHeight: number,
  targetWidth?: number,
  targetHeight?: number,
  lockAspect = true
): { width: number; height: number } {
  const safeSrcW = Math.max(1, srcWidth);
  const safeSrcH = Math.max(1, srcHeight);

  if (!lockAspect) {
    return {
      width: Math.max(1, Math.round(targetWidth ?? safeSrcW)),
      height: Math.max(1, Math.round(targetHeight ?? safeSrcH)),
    };
  }

  if (targetWidth && targetWidth > 0 && !targetHeight) {
    return {
      width: Math.round(targetWidth),
      height: Math.max(1, Math.round((targetWidth / safeSrcW) * safeSrcH)),
    };
  }

  if (targetHeight && targetHeight > 0 && !targetWidth) {
    return {
      width: Math.max(1, Math.round((targetHeight / safeSrcH) * safeSrcW)),
      height: Math.round(targetHeight),
    };
  }

  if (targetWidth && targetHeight) {
    return {
      width: Math.max(1, Math.round(targetWidth)),
      height: Math.max(1, Math.round(targetHeight)),
    };
  }

  return { width: safeSrcW, height: safeSrcH };
}

async function decodeHeicIfNeeded(file: File): Promise<Blob> {
  const lower = file.name.toLowerCase();
  const isHeic =
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    lower.endsWith(".heic") ||
    lower.endsWith(".heif");

  if (!isHeic) return file;

  const heic2anyModule = await import("heic2any");
  const converter = heic2anyModule.default;
  const converted = await converter({
    blob: file,
    toType: "image/png",
    quality: 0.95,
  });
  return Array.isArray(converted) ? converted[0] : converted;
}

interface DecodedImageHandle {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

/**
 * Decodes images using native off-main-thread createImageBitmap when available
 * for faster throughput, falling back cleanly to HTMLImageElement.
 */
async function decodeImageFast(file: File): Promise<DecodedImageHandle> {
  const blob = await decodeHeicIfNeeded(file);

  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(blob);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback below
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not decode "${file.name}" as a valid image.`));
    };
    img.src = objectUrl;
  });
}

export async function loadImageElementFromFile(
  file: File
): Promise<{ img: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
  const decoded = await decodeImageFast(file);
  return {
    img: decoded.source,
    width: decoded.width,
    height: decoded.height,
    cleanup: decoded.cleanup,
  };
}

function createFastCanvas(width: number, height: number): {
  canvas: OffscreenCanvas | HTMLCanvasElement;
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
} {
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d");
    if (ctx) return { canvas, ctx };
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable.");
  return { canvas, ctx };
}

async function encodeFastCanvas(
  canvas: OffscreenCanvas | HTMLCanvasElement,
  mime: OutputImageFormat,
  quality?: number
): Promise<Blob> {
  if ("convertToBlob" in canvas && typeof canvas.convertToBlob === "function") {
    return canvas.convertToBlob({ type: mime, quality });
  }
  return new Promise((resolve, reject) => {
    (canvas as HTMLCanvasElement).toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Canvas failed to encode output image."));
          return;
        }
        resolve(blob);
      },
      mime,
      quality
    );
  });
}

function applySignatureCleanup(
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum > 168) {
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
    } else {
      data[i] = Math.max(0, Math.round(r * 0.78));
      data[i + 1] = Math.max(0, Math.round(g * 0.78));
      data[i + 2] = Math.max(0, Math.round(b * 0.78));
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

export async function renderImageTransformed(
  file: File,
  options: {
    width?: number;
    height?: number;
    crop?: { sx: number; sy: number; sw: number; sh: number };
    format: OutputImageFormat;
    quality?: number;
    cleanSignaturePaper?: boolean;
    coverFit?: boolean;
  }
): Promise<{ blob: Blob; width: number; height: number }> {
  const { source, width: natW, height: natH, cleanup } = await decodeImageFast(file);
  try {
    const sx = options.crop ? Math.max(0, options.crop.sx) : 0;
    const sy = options.crop ? Math.max(0, options.crop.sy) : 0;
    const sw = options.crop ? Math.max(1, Math.min(natW - sx, options.crop.sw)) : natW;
    const sh = options.crop ? Math.max(1, Math.min(natH - sy, options.crop.sh)) : natH;

    const outW = Math.max(1, Math.round(options.width ?? sw));
    const outH = Math.max(1, Math.round(options.height ?? sh));

    const { canvas, ctx } = createFastCanvas(outW, outH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    if (options.format === "image/jpeg") {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, outW, outH);
    }

    if (options.coverFit) {
      const srcRatio = sw / sh;
      const dstRatio = outW / outH;
      let drawSx = sx;
      let drawSy = sy;
      let drawSw = sw;
      let drawSh = sh;
      if (srcRatio > dstRatio) {
        drawSw = sh * dstRatio;
        drawSx = sx + (sw - drawSw) / 2;
      } else {
        drawSh = sw / dstRatio;
        drawSy = sy + (sh - drawSh) / 2;
      }
      ctx.drawImage(source, drawSx, drawSy, drawSw, drawSh, 0, 0, outW, outH);
    } else {
      ctx.drawImage(source, sx, sy, sw, sh, 0, 0, outW, outH);
    }

    if (options.cleanSignaturePaper) {
      applySignatureCleanup(ctx, outW, outH);
    }

    const blob = await encodeFastCanvas(canvas, options.format, options.quality ?? 0.85);
    return { blob, width: outW, height: outH };
  } finally {
    cleanup();
  }
}

export async function reduceImageToTargetKb(
  file: File,
  targetKb: number,
  options?: {
    targetWidth?: number;
    targetHeight?: number;
    cleanSignaturePaper?: boolean;
    coverFit?: boolean;
  }
): Promise<{ blob: Blob; width: number; height: number; reachedTarget: boolean }> {
  const targetBytes = Math.max(2048, Math.round(targetKb * 1024));
  const { source, width: natW, height: natH, cleanup } = await decodeImageFast(file);

  try {
    // Fast-path: already JPEG under target size with no resize or paper clean requested
    if (
      file.type === "image/jpeg" &&
      file.size <= targetBytes &&
      !options?.targetWidth &&
      !options?.targetHeight &&
      !options?.cleanSignaturePaper
    ) {
      return {
        blob: file,
        width: natW,
        height: natH,
        reachedTarget: true,
      };
    }

    let curW = options?.targetWidth ?? natW;
    let curH = options?.targetHeight ?? natH;

    // Pre-scale oversized unconstrained photos before binary search to skip redundant passes
    if (!options?.targetWidth && !options?.targetHeight && file.size > targetBytes * 6 && curW > 1400) {
      const ratio = Math.max(0.35, Math.min(0.85, Math.sqrt((targetBytes * 4) / file.size)));
      curW = Math.max(320, Math.round(curW * ratio));
      curH = Math.max(320, Math.round(curH * ratio));
    }

    const drawToCanvas = (w: number, h: number) => {
      const { canvas, ctx } = createFastCanvas(w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, w, h);

      if (options?.coverFit) {
        const srcRatio = natW / natH;
        const dstRatio = w / h;
        let sx = 0;
        let sy = 0;
        let sw = natW;
        let sh = natH;
        if (srcRatio > dstRatio) {
          sw = natH * dstRatio;
          sx = (natW - sw) / 2;
        } else {
          sh = natW / dstRatio;
          sy = (natH - sh) / 2;
        }
        ctx.drawImage(source, sx, sy, sw, sh, 0, 0, w, h);
      } else {
        ctx.drawImage(source, 0, 0, w, h);
      }

      if (options?.cleanSignaturePaper) {
        applySignatureCleanup(ctx, w, h);
      }
      return canvas;
    };

    for (let scalePass = 0; scalePass < 4; scalePass++) {
      // Draw once per dimension pass and reuse the canvas across all quality tests
      const canvas = drawToCanvas(curW, curH);

      // Quick probe at minimum quality floor before running binary search
      const floorBlob = await encodeFastCanvas(canvas, "image/jpeg", 0.14);
      if (floorBlob.size > targetBytes) {
        if (options?.targetWidth && options?.targetHeight) {
          const minBlob = await encodeFastCanvas(canvas, "image/jpeg", 0.08);
          return {
            blob: minBlob,
            width: curW,
            height: curH,
            reachedTarget: minBlob.size <= targetBytes,
          };
        }
        curW = Math.max(80, Math.round(curW * 0.7));
        curH = Math.max(80, Math.round(curH * 0.7));
        continue;
      }

      let low = 0.14;
      let high = 0.94;
      let bestBlob = floorBlob;

      for (let step = 0; step < 5; step++) {
        const mid = (low + high) / 2;
        const candidate = await encodeFastCanvas(canvas, "image/jpeg", mid);
        if (candidate.size <= targetBytes) {
          bestBlob = candidate;
          low = mid;
        } else {
          high = mid;
        }
      }

      return {
        blob: bestBlob,
        width: curW,
        height: curH,
        reachedTarget: true,
      };
    }

    const fallbackCanvas = drawToCanvas(curW, curH);
    const fallbackBlob = await encodeFastCanvas(fallbackCanvas, "image/jpeg", 0.12);
    return {
      blob: fallbackBlob,
      width: curW,
      height: curH,
      reachedTarget: fallbackBlob.size <= targetBytes,
    };
  } finally {
    cleanup();
  }
}

export async function normalizeImageFileForPdf(
  file: File
): Promise<{ bytes: Uint8Array; mime: "image/jpeg" | "image/png" }> {
  const lower = file.name.toLowerCase();
  if (file.type === "image/jpeg" || lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
    return { bytes: new Uint8Array(await file.arrayBuffer()), mime: "image/jpeg" };
  }
  if (
    (file.type === "image/png" || lower.endsWith(".png")) &&
    file.size <= 250 * 1024
  ) {
    return { bytes: new Uint8Array(await file.arrayBuffer()), mime: "image/png" };
  }
  const { blob } = await renderImageTransformed(file, {
    format: "image/jpeg",
    quality: 0.92,
  });
  return { bytes: new Uint8Array(await blob.arrayBuffer()), mime: "image/jpeg" };
}

export async function mergePhotoAndSignature(
  photoFile: File,
  signatureFile: File,
  options: {
    layout: "vertical" | "horizontal";
    outputFormat: "image/jpeg" | "application/pdf";
    maxKb?: number;
  }
): Promise<{ blob: Blob; width: number; height: number }> {
  const [photo, sig] = await Promise.all([
    decodeImageFast(photoFile),
    decodeImageFast(signatureFile),
  ]);

  try {
    const gap = 24;
    const padding = 24;
    const photoW = 420;
    const photoH = Math.round((photo.height / photo.width) * photoW);

    let canvasW = 0;
    let canvasH = 0;

    if (options.layout === "vertical") {
      const sigW = photoW;
      const sigH = Math.max(80, Math.round((sig.height / sig.width) * sigW));
      canvasW = photoW + padding * 2;
      canvasH = padding * 2 + photoH + gap + sigH;
      const { canvas, ctx } = createFastCanvas(canvasW, canvasH);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvasW, canvasH);
      ctx.drawImage(photo.source, padding, padding, photoW, photoH);
      ctx.drawImage(sig.source, padding, padding + photoH + gap, sigW, sigH);

      return finalizeMergedOutput(canvas, canvasW, canvasH, options);
    } else {
      const sigW = 360;
      const sigH = Math.round((sig.height / sig.width) * sigW);
      canvasW = padding * 2 + photoW + gap + sigW;
      canvasH = padding * 2 + Math.max(photoH, sigH);
      const { canvas, ctx } = createFastCanvas(canvasW, canvasH);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvasW, canvasH);
      ctx.drawImage(photo.source, padding, (canvasH - photoH) / 2, photoW, photoH);
      ctx.drawImage(sig.source, padding + photoW + gap, (canvasH - sigH) / 2, sigW, sigH);

      return finalizeMergedOutput(canvas, canvasW, canvasH, options);
    }
  } finally {
    photo.cleanup();
    sig.cleanup();
  }
}

async function finalizeMergedOutput(
  canvas: OffscreenCanvas | HTMLCanvasElement,
  width: number,
  height: number,
  options: { outputFormat: "image/jpeg" | "application/pdf"; maxKb?: number }
): Promise<{ blob: Blob; width: number; height: number }> {
  let jpgBlob = await encodeFastCanvas(canvas, "image/jpeg", 0.9);
  if (options.maxKb && jpgBlob.size > options.maxKb * 1024) {
    for (const q of [0.75, 0.58, 0.42, 0.28, 0.16]) {
      const candidate = await encodeFastCanvas(canvas, "image/jpeg", q);
      jpgBlob = candidate;
      if (candidate.size <= options.maxKb * 1024) break;
    }
  }

  if (options.outputFormat === "application/pdf") {
    const pdfBytes = await createPdfFromImages(
      [{ bytes: new Uint8Array(await jpgBlob.arrayBuffer()), mime: "image/jpeg" }],
      { pageSize: "A4", orientation: "portrait", marginPt: 36 }
    );
    return {
      blob: new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }),
      width,
      height,
    };
  }

  return { blob: jpgBlob, width, height };
}
