import { PDFArray, PDFDict, PDFDocument, PDFName } from "@cantoo/pdf-lib";
import { buildPdfFromRenderedPageImages } from "./pdf-core";
import { renderPdfPageToDataUrl } from "./pdf-render";
import {
  createFastCanvas,
  decodeImageFast,
  encodeFastCanvas,
  type OutputImageFormat,
} from "./image-core";

export interface WatermarkMaskRegion {
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
}

export interface WatermarkBrushPoint {
  xPct: number;
  yPct: number;
  rPct: number;
}

/**
 * Onion-peel patch-propagation inpainting across any masked region (mask[i] === 1).
 * Works cleanly in pure JS memory and unit tests.
 */
export function inpaintMaskFromRgba(
  srcData: Uint8ClampedArray,
  width: number,
  height: number,
  mask: Uint8Array
): Uint8ClampedArray {
  const total = width * height;
  const out = new Uint8ClampedArray(srcData);
  const known = new Uint8Array(total);

  let remaining = 0;
  for (let i = 0; i < total; i++) {
    if (mask[i] === 0 && out[i * 4 + 3] > 10) {
      known[i] = 1;
    } else if (mask[i] === 1) {
      remaining++;
    }
  }

  if (remaining === 0) return out;

  const offsets = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];

  // Concentric inward fill from known perimeter neighbors
  let guard = 0;
  while (remaining > 0 && guard < width + height) {
    guard++;
    const filledThisRound: number[] = [];

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        if (known[idx] === 1 || mask[idx] === 0) continue;

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let wSum = 0;

        for (const [dx, dy] of offsets) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const nIdx = ny * width + nx;
          if (known[nIdx] === 1) {
            const weight = dx === 0 || dy === 0 ? 1.4 : 1.0;
            const np = nIdx * 4;
            rSum += out[np] * weight;
            gSum += out[np + 1] * weight;
            bSum += out[np + 2] * weight;
            wSum += weight;
          }
        }

        if (wSum > 0) {
          const p = idx * 4;
          out[p] = Math.round(rSum / wSum);
          out[p + 1] = Math.round(gSum / wSum);
          out[p + 2] = Math.round(bSum / wSum);
          out[p + 3] = 255;
          filledThisRound.push(idx);
        }
      }
    }

    if (filledThisRound.length === 0) break;
    for (const idx of filledThisRound) known[idx] = 1;
    remaining -= filledThisRound.length;
  }

  // Soft 2-pass directional smoothing only inside healed mask pixels so seams vanish
  for (let pass = 0; pass < 2; pass++) {
    const snapshot = new Uint8ClampedArray(out);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        if (mask[idx] !== 1) continue;
        let rS = 0;
        let gS = 0;
        let bS = 0;
        let c = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const np = ((y + dy) * width + (x + dx)) * 4;
            rS += snapshot[np];
            gS += snapshot[np + 1];
            bS += snapshot[np + 2];
            c++;
          }
        }
        const p = idx * 4;
        out[p] = Math.round(rS / c);
        out[p + 1] = Math.round(gS / c);
        out[p + 2] = Math.round(bS / c);
      }
    }
  }

  return out;
}

/**
 * Cleans pale gray / light translucent watermarks on white-background scans & documents
 * while keeping crisp dark printed/handwritten text intact.
 */
export function cleanLightWatermarkOnPaperRgba(
  srcData: Uint8ClampedArray,
  width: number,
  height: number,
  strength = 55
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(srcData);
  const total = width * height;
  // Strength 10..90 tunes luminance floor above which pale marks brighten to pure white
  const lumFloor = 235 - Math.min(90, Math.max(10, strength)) * 0.85; // ~158..226

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const r = out[p];
    const g = out[p + 1];
    const b = out[p + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);

    if (lum >= lumFloor && sat <= 58) {
      out[p] = 255;
      out[p + 1] = 255;
      out[p + 2] = 255;
    } else if (lum < lumFloor * 0.72) {
      // Gently crisp dark ink
      out[p] = Math.max(0, Math.round(r * 0.92));
      out[p + 1] = Math.max(0, Math.round(g * 0.92));
      out[p + 2] = Math.max(0, Math.round(b * 0.92));
    }
  }

  return out;
}

export function buildMaskFromBoxesAndBrush(
  width: number,
  height: number,
  boxes: WatermarkMaskRegion[],
  brush: WatermarkBrushPoint[]
): Uint8Array {
  const mask = new Uint8Array(width * height);

  for (const box of boxes) {
    const x0 = Math.max(0, Math.floor(box.xPct * width));
    const y0 = Math.max(0, Math.floor(box.yPct * height));
    const x1 = Math.min(width - 1, Math.ceil((box.xPct + box.wPct) * width));
    const y1 = Math.min(height - 1, Math.ceil((box.yPct + box.hPct) * height));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        mask[y * width + x] = 1;
      }
    }
  }

  const maxDim = Math.max(width, height);
  for (const pt of brush) {
    const cx = pt.xPct * width;
    const cy = pt.yPct * height;
    const rPx = Math.max(4, pt.rPct * maxDim);
    const r2 = rPx * rPx;
    const x0 = Math.max(0, Math.floor(cx - rPx));
    const y0 = Math.max(0, Math.floor(cy - rPx));
    const x1 = Math.min(width - 1, Math.ceil(cx + rPx));
    const y1 = Math.min(height - 1, Math.ceil(cy + rPx));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        if (dx * dx + dy * dy <= r2) {
          mask[y * width + x] = 1;
        }
      }
    }
  }

  return mask;
}

export async function removeImageWatermark(
  file: File,
  options: {
    boxes: WatermarkMaskRegion[];
    brush: WatermarkBrushPoint[];
    cleanPalePaper: boolean;
    paperStrength: number;
    outputFormat: OutputImageFormat;
  }
): Promise<{ blob: Blob; width: number; height: number }> {
  const decoded = await decodeImageFast(file);
  try {
    const w = decoded.width;
    const h = decoded.height;
    const { canvas, ctx } = createFastCanvas(w, h);
    ctx.drawImage(decoded.source, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    let working: Uint8ClampedArray = new Uint8ClampedArray(imgData.data);

    if (options.cleanPalePaper) {
      working = cleanLightWatermarkOnPaperRgba(working, w, h, options.paperStrength);
    }

    if (options.boxes.length > 0 || options.brush.length > 0) {
      const mask = buildMaskFromBoxesAndBrush(w, h, options.boxes, options.brush);
      working = inpaintMaskFromRgba(working, w, h, mask);
    }

    imgData.data.set(working);
    ctx.putImageData(imgData, 0, 0);
    const blob = await encodeFastCanvas(
      canvas,
      options.outputFormat,
      options.outputFormat === "image/jpeg" ? 0.94 : 1.0
    );
    return { blob, width: w, height: h };
  } finally {
    decoded.cleanup();
  }
}

export async function removePdfWatermarks(
  buffer: Uint8Array,
  options: {
    stripAnnotations: boolean;
    cleanPalePaper: boolean;
    paperStrength: number;
    boxes: WatermarkMaskRegion[];
    onProgress?: (pct: number) => void;
  }
): Promise<{ bytes: Uint8Array; removedAnnotations: number; pageCount: number }> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pages = doc.getPages();
  let removedAnnotations = 0;

  if (options.stripAnnotations) {
    for (const page of pages) {
      const annots = page.node.Annots();
      if (!(annots instanceof PDFArray)) continue;

      const keptRefs = [];
      for (let i = 0; i < annots.size(); i++) {
        const raw = annots.get(i);
        const lookedUp = doc.context.lookup(raw);
        if (lookedUp instanceof PDFDict) {
          const subtype = lookedUp.get(PDFName.of("Subtype"));
          const subStr = subtype ? subtype.toString() : "";
          if (subStr === "/Watermark" || subStr === "/Stamp") {
            removedAnnotations++;
            continue;
          }
        }
        keptRefs.push(raw);
      }

      if (keptRefs.length !== annots.size()) {
        if (keptRefs.length === 0) {
          page.node.delete(PDFName.of("Annots"));
        } else {
          const nextArr = doc.context.obj(keptRefs);
          page.node.set(PDFName.of("Annots"), nextArr);
        }
      }
    }
  }

  // If no pixel-level cleanup requested, return vector PDF with stripped watermark/stamp annotations
  if (!options.cleanPalePaper && options.boxes.length === 0) {
    options.onProgress?.(100);
    const saved = await doc.save({ useObjectStreams: false });
    return {
      bytes: saved,
      removedAnnotations,
      pageCount: pages.length,
    };
  }

  // Otherwise render pages cleanly, strip pale paper watermarks and/or inpaint box regions
  const intermediateBytes = await doc.save({ useObjectStreams: false });
  const renderedPages: Array<{ jpegBytes: Uint8Array; widthPt: number; heightPt: number }> = [];

  for (let i = 0; i < pages.length; i++) {
    const rendered = await renderPdfPageToDataUrl(intermediateBytes, i, 1.8);
    const { dataUrl, widthPt, heightPt } = rendered;
    const rawBlob = await (await fetch(dataUrl)).blob();
    const decodedPage = await decodeImageFast(
      new File([rawBlob], `page-${i + 1}.jpg`, { type: rawBlob.type || "image/jpeg" })
    );
    try {
      const { canvas, ctx } = createFastCanvas(decodedPage.width, decodedPage.height);
      ctx.drawImage(decodedPage.source, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let working: Uint8ClampedArray = new Uint8ClampedArray(imgData.data);
      if (options.cleanPalePaper) {
        working = cleanLightWatermarkOnPaperRgba(
          working,
          canvas.width,
          canvas.height,
          options.paperStrength
        );
      }
      if (options.boxes.length > 0) {
        const mask = buildMaskFromBoxesAndBrush(
          canvas.width,
          canvas.height,
          options.boxes,
          []
        );
        working = inpaintMaskFromRgba(working, canvas.width, canvas.height, mask);
      }
      imgData.data.set(working);
      ctx.putImageData(imgData, 0, 0);
      const blob = await encodeFastCanvas(canvas, "image/jpeg", 0.92);
      renderedPages.push({
        jpegBytes: new Uint8Array(await blob.arrayBuffer()),
        widthPt,
        heightPt,
      });
    } finally {
      decodedPage.cleanup();
    }
    options.onProgress?.(Math.round(((i + 1) / pages.length) * 95));
  }

  const outBytes = await buildPdfFromRenderedPageImages(renderedPages, false);
  options.onProgress?.(100);
  return {
    bytes: outBytes,
    removedAnnotations,
    pageCount: pages.length,
  };
}
