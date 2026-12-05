import { createPdfFromImages } from "./pdf-core";
import { detectFileTypeFromBytes } from "./validation";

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

function sniffImageMimeAndTrim(
  rawBytes: Uint8Array,
  declaredMime: string,
  filename: string
): { bytes: Uint8Array; mime: string; isHeic: boolean } {
  const detected = detectFileTypeFromBytes(rawBytes, filename);
  if (detected === "jpeg") {
    // Trim accidental leading null/whitespace bytes before FF D8 FF
    let offset = 0;
    const limit = Math.min(rawBytes.length - 2, 32);
    for (let i = 0; i < limit; i++) {
      if (rawBytes[i] === 0xff && rawBytes[i + 1] === 0xd8 && rawBytes[i + 2] === 0xff) {
        offset = i;
        break;
      }
    }
    return {
      bytes: offset > 0 ? rawBytes.subarray(offset) : rawBytes,
      mime: "image/jpeg",
      isHeic: false,
    };
  }
  if (detected === "png") return { bytes: rawBytes, mime: "image/png", isHeic: false };
  if (detected === "webp") return { bytes: rawBytes, mime: "image/webp", isHeic: false };
  if (detected === "gif") return { bytes: rawBytes, mime: "image/gif", isHeic: false };
  if (detected === "bmp") return { bytes: rawBytes, mime: "image/bmp", isHeic: false };
  if (detected === "avif") return { bytes: rawBytes, mime: "image/avif", isHeic: false };
  if (detected === "heic") return { bytes: rawBytes, mime: "image/heic", isHeic: true };

  const lower = filename.toLowerCase();
  const isHeic =
    declaredMime === "image/heic" ||
    declaredMime === "image/heif" ||
    lower.endsWith(".heic") ||
    lower.endsWith(".heif");

  return {
    bytes: rawBytes,
    mime: declaredMime || "image/jpeg",
    isHeic,
  };
}

/**
 * Strips potentially malformed JPEG APP1-APP15 / COM metadata segments (EXIF, XMP, ICC, Adobe)
 * while keeping core scan tables (SOF, DQT, DHT, DRI, SOS) intact so corrupt mobile EXIF tags
 * no longer break browser JPEG decoding.
 */
export function stripJpegMetadataSegments(jpegBytes: Uint8Array): Uint8Array | null {
  if (jpegBytes.length < 4 || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) {
    return null;
  }

  const chunks: Uint8Array[] = [jpegBytes.subarray(0, 2)];
  let pos = 2;

  while (pos + 1 < jpegBytes.length) {
    if (jpegBytes[pos] !== 0xff) break;
    while (pos < jpegBytes.length && jpegBytes[pos] === 0xff) pos++;
    if (pos >= jpegBytes.length) break;

    const marker = jpegBytes[pos];
    pos++;

    // Start Of Scan (0xDA) or End Of Image (0xD9): copy remainder untouched
    if (marker === 0xda) {
      chunks.push(jpegBytes.subarray(pos - 2));
      const total = chunks.reduce((s, c) => s + c.length, 0);
      const out = new Uint8Array(total);
      let cursor = 0;
      for (const c of chunks) {
        out.set(c, cursor);
        cursor += c.length;
      }
      return out;
    }
    if (marker === 0xd9) {
      chunks.push(new Uint8Array([0xff, 0xd9]));
      break;
    }
    // Standalone markers (RSTn / TEM)
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      chunks.push(new Uint8Array([0xff, marker]));
      continue;
    }

    if (pos + 1 >= jpegBytes.length) break;
    const segLen = (jpegBytes[pos] << 8) | jpegBytes[pos + 1];
    if (segLen < 2 || pos + segLen > jpegBytes.length) break;

    // Strip APP1..APP15 (0xE1..0xEF) & COM (0xFE) which often contain corrupted EXIF/ICC tags,
    // while keeping APP0/JFIF (0xE0) and core quantization/Huffman/frame segments.
    const isVolatileMeta = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!isVolatileMeta) {
      chunks.push(jpegBytes.subarray(pos - 2, pos + segLen));
    }
    pos += segLen;
  }

  const total = chunks.reduce((s, c) => s + c.length, 0);
  if (total <= 2) return null;
  const out = new Uint8Array(total);
  let cursor = 0;
  for (const c of chunks) {
    out.set(c, cursor);
    cursor += c.length;
  }
  return out;
}

async function convertHeicBlobToPng(blob: Blob): Promise<Blob> {
  const heic2anyModule = await import("heic2any");
  const converter = heic2anyModule.default;
  const converted = await converter({
    blob,
    toType: "image/png",
    quality: 0.95,
  });
  return Array.isArray(converted) ? converted[0] : converted;
}

async function decodeBlobViaHtmlImage(blob: Blob): Promise<DecodedImageHandle> {
  const objectUrl = URL.createObjectURL(blob);
  try {
    return await new Promise<DecodedImageHandle>((resolve, reject) => {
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
        reject(new Error("Object URL decode failed"));
      };
      img.src = objectUrl;
    });
  } catch {
    // Second fallback using FileReader data URL for browsers/webviews picky about blob URLs
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("FileReader decode failed"));
      reader.readAsDataURL(blob);
    });
    return new Promise<DecodedImageHandle>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve({
          source: img,
          width: img.naturalWidth,
          height: img.naturalHeight,
          cleanup: () => {},
        });
      };
      img.onerror = () => reject(new Error("Data URL decode failed"));
      img.src = dataUrl;
    });
  }
}

interface DecodedImageHandle {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

/**
 * Multi-stage resilient image decoder:
 * 1. Inspects true magic bytes (handling WebP/PNG/HEIC files saved as `.jpg`)
 * 2. Tries off-main-thread createImageBitmap (and `imageOrientation: "none"` for broken EXIF)
 * 3. Strips malformed JPEG APP/EXIF segments if needed
 * 4. Falls back cleanly to HTMLImageElement via Blob URL & Data URL.
 */
export async function decodeImageFast(file: File): Promise<DecodedImageHandle> {
  const rawBytes = new Uint8Array(await file.arrayBuffer());
  const { bytes, mime, isHeic } = sniffImageMimeAndTrim(rawBytes, file.type, file.name);
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);

  const candidates: Blob[] = [];
  if (isHeic) {
    try {
      const pngBlob = await convertHeicBlobToPng(new Blob([copy], { type: "image/heic" }));
      candidates.push(pngBlob);
    } catch {
      candidates.push(new Blob([copy], { type: "image/heic" }));
    }
  } else {
    candidates.push(new Blob([copy], { type: mime }));
    if (mime === "image/jpeg") {
      const stripped = stripJpegMetadataSegments(copy);
      if (stripped) {
        const strippedCopy = new Uint8Array(stripped.length);
        strippedCopy.set(stripped);
        candidates.push(new Blob([strippedCopy], { type: "image/jpeg" }));
      }
    }
  }

  for (const candidate of candidates) {
    if (typeof createImageBitmap === "function") {
      try {
        const bitmap = await createImageBitmap(candidate);
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          cleanup: () => bitmap.close(),
        };
      } catch {
        // Retry without EXIF orientation transform if header rotation tag is malformed
        try {
          const bitmap = await createImageBitmap(candidate, {
            imageOrientation: "none",
          } as ImageBitmapOptions);
          return {
            source: bitmap,
            width: bitmap.width,
            height: bitmap.height,
            cleanup: () => bitmap.close(),
          };
        } catch {
          // Proceed to HTMLImageElement fallback
        }
      }
    }

    try {
      return await decodeBlobViaHtmlImage(candidate);
    } catch {
      // Try next candidate
    }
  }

  throw new Error(
    `Could not decode "${file.name}" as a valid image. Try re-saving the photo or converting it cleanly.`
  );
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

export function createFastCanvas(width: number, height: number): {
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

export async function encodeFastCanvas(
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
    rotateDeg?: number;
    flipX?: boolean;
    flipY?: boolean;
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

    const baseW = Math.max(1, Math.round(options.width ?? sw));
    const baseH = Math.max(1, Math.round(options.height ?? sh));
    const rot = ((options.rotateDeg ?? 0) % 360 + 360) % 360;
    const rad = (rot * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    const outW =
      rot === 0 || rot === 180
        ? baseW
        : rot === 90 || rot === 270
        ? baseH
        : Math.max(1, Math.round(baseW * cos + baseH * sin));
    const outH =
      rot === 0 || rot === 180
        ? baseH
        : rot === 90 || rot === 270
        ? baseW
        : Math.max(1, Math.round(baseW * sin + baseH * cos));

    const { canvas, ctx } = createFastCanvas(outW, outH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    if (options.format === "image/jpeg" || (rot !== 0 && rot % 90 !== 0)) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, outW, outH);
    }

    ctx.save();
    ctx.translate(outW / 2, outH / 2);
    if (rot !== 0) ctx.rotate(rad);
    if (options.flipX || options.flipY) {
      ctx.scale(options.flipX ? -1 : 1, options.flipY ? -1 : 1);
    }

    if (options.coverFit) {
      const srcRatio = sw / sh;
      const dstRatio = baseW / baseH;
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
      ctx.drawImage(source, drawSx, drawSy, drawSw, drawSh, -baseW / 2, -baseH / 2, baseW, baseH);
    } else {
      ctx.drawImage(source, sx, sy, sw, sh, -baseW / 2, -baseH / 2, baseW, baseH);
    }
    ctx.restore();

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
  const rawBytes = new Uint8Array(await file.arrayBuffer());
  const detected = detectFileTypeFromBytes(rawBytes, file.name);

  // Preserve original JPEG & PNG bytes losslessly without any auto-compression or downscaling
  if (detected === "jpeg") {
    return { bytes: rawBytes, mime: "image/jpeg" };
  }
  if (detected === "png") {
    return { bytes: rawBytes, mime: "image/png" };
  }

  // Convert non-PDF-native image formats (WebP, HEIC, AVIF, BMP, GIF) to lossless PNG
  const { blob } = await renderImageTransformed(file, {
    format: "image/png",
    quality: 1.0,
  });
  return { bytes: new Uint8Array(await blob.arrayBuffer()), mime: "image/png" };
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
