import { PDFDocument, PDFName, PDFRawStream } from "@cantoo/pdf-lib";
import { getOptimalConcurrency, mapWithConcurrency } from "./concurrency";
import { buildPdfFromRenderedPageImages } from "./pdf-core";
import { runPdfWorkerJob } from "@/lib/workers/run-pdf-worker";

let pdfjsCached: typeof import("pdfjs-dist") | null = null;

async function getPdfJs() {
  if (pdfjsCached) return pdfjsCached;
  const pdfjs = await import("pdfjs-dist");
  if (typeof window !== "undefined") {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }
  pdfjsCached = pdfjs;
  return pdfjs;
}

export function prewarmPdfJsWorker(): void {
  if (typeof window === "undefined" || typeof DOMMatrix === "undefined") return;
  void getPdfJs().catch(() => {});
}

export interface PdfPageThumbnail {
  pageIndex: number;
  dataUrl: string;
  widthPt: number;
  heightPt: number;
}

export interface PdfHealthReport {
  pageCount: number;
  isEncrypted: boolean;
  structuralValid: boolean;
  searchablePages: number;
  scannedOnlyPages: number;
  fontsDetected: string[];
  pageDimensions: Array<{ page: number; widthPt: number; heightPt: number }>;
  warnings: string[];
}

function createRenderSurface(width: number, height: number): {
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
  const ctx = canvas.getContext("2d")!;
  return { canvas, ctx };
}

async function surfaceToBlob(
  canvas: OffscreenCanvas | HTMLCanvasElement,
  mime: string,
  quality?: number
): Promise<Blob> {
  if ("convertToBlob" in canvas && typeof canvas.convertToBlob === "function") {
    return canvas.convertToBlob({ type: mime, quality });
  }
  return new Promise<Blob>((resolve, reject) => {
    (canvas as HTMLCanvasElement).toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Canvas image encoding failed"))),
      mime,
      quality
    );
  });
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to encode preview thumbnail"));
    reader.readAsDataURL(blob);
  });
}

export async function getPdfInfoAndThumbnails(
  buffer: Uint8Array,
  maxThumbPages = 40,
  thumbScale = 0.4
): Promise<{ pageCount: number; thumbnails: PdfPageThumbnail[] }> {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: buffer.slice() });
  const doc = await loadingTask.promise;
  const pageCount = doc.numPages;
  const limit = Math.min(pageCount, maxThumbPages);
  const pageNums = Array.from({ length: limit }, (_, i) => i + 1);

  try {
    const thumbnails = await mapWithConcurrency(
      pageNums,
      getOptimalConcurrency(4),
      async (pageNum) => {
        const page = await doc.getPage(pageNum);
        const baseViewport = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: thumbScale });
        const w = Math.max(1, Math.round(viewport.width));
        const h = Math.max(1, Math.round(viewport.height));
        const { canvas, ctx } = createRenderSurface(w, h);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);

        await page.render({
          canvasContext: ctx as unknown as CanvasRenderingContext2D,
          viewport,
          canvas: canvas as unknown as HTMLCanvasElement,
        }).promise;

        const dataUrl =
          "toDataURL" in canvas && typeof canvas.toDataURL === "function"
            ? canvas.toDataURL("image/jpeg", 0.78)
            : await blobToDataUrl(await surfaceToBlob(canvas, "image/jpeg", 0.78));

        page.cleanup();
        return {
          pageIndex: pageNum - 1,
          dataUrl,
          widthPt: Math.round(baseViewport.width),
          heightPt: Math.round(baseViewport.height),
        };
      }
    );

    return { pageCount, thumbnails };
  } finally {
    await loadingTask.destroy();
  }
}

export async function renderPdfPageToDataUrl(
  buffer: Uint8Array,
  pageIndex: number,
  scale = 1.3
): Promise<{ dataUrl: string; widthPx: number; heightPx: number; widthPt: number; heightPt: number }> {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: buffer.slice() });
  const doc = await loadingTask.promise;
  try {
    const page = await doc.getPage(pageIndex + 1);
    const baseVp = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale });
    const w = Math.max(1, Math.round(vp.width));
    const h = Math.max(1, Math.round(vp.height));
    const { canvas, ctx } = createRenderSurface(w, h);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);
    await page.render({
      canvasContext: ctx as unknown as CanvasRenderingContext2D,
      viewport: vp,
      canvas: canvas as unknown as HTMLCanvasElement,
    }).promise;
    const dataUrl =
      "toDataURL" in canvas && typeof canvas.toDataURL === "function"
        ? canvas.toDataURL("image/png")
        : await blobToDataUrl(await surfaceToBlob(canvas, "image/png"));
    page.cleanup();
    return {
      dataUrl,
      widthPx: w,
      heightPx: h,
      widthPt: baseVp.width,
      heightPt: baseVp.height,
    };
  } finally {
    await loadingTask.destroy();
  }
}

export async function extractPdfTextPages(
  buffer: Uint8Array,
  onProgress?: (percent: number) => void
): Promise<{ pages: string[]; totalCharacters: number }> {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: buffer.slice() });
  const doc = await loadingTask.promise;
  const pageNums = Array.from({ length: doc.numPages }, (_, i) => i + 1);

  try {
    const pages = await mapWithConcurrency(
      pageNums,
      getOptimalConcurrency(4),
      async (pageNum) => {
        const page = await doc.getPage(pageNum);
        const textContent = await page.getTextContent();
        const lines: string[] = [];
        let currentLine = "";
        let lastY: number | null = null;

        for (const item of textContent.items) {
          if (!("str" in item)) continue;
          const y = Array.isArray(item.transform) ? item.transform[5] : null;
          if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
            if (currentLine.trim()) lines.push(currentLine.trim());
            currentLine = item.str;
          } else {
            currentLine += (currentLine && !currentLine.endsWith(" ") && item.str ? " " : "") + item.str;
          }
          if (y !== null) lastY = y;
        }
        if (currentLine.trim()) lines.push(currentLine.trim());
        page.cleanup();
        return lines.join("\n");
      },
      (done, total) => onProgress?.(Math.round((done / total) * 100))
    );

    const totalCharacters = pages.reduce(
      (sum, text) => sum + text.replace(/\s+/g, "").length,
      0
    );
    return { pages, totalCharacters };
  } finally {
    await loadingTask.destroy();
  }
}

export interface PdfStructuredTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  fontSize: number;
}

export interface PdfStructuredPage {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  items: PdfStructuredTextItem[];
}

export async function extractPdfStructuredPages(
  buffer: Uint8Array,
  onProgress?: (percent: number) => void
): Promise<{ pages: PdfStructuredPage[]; totalCharacters: number }> {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: buffer.slice() });
  const doc = await loadingTask.promise;
  const pageNums = Array.from({ length: doc.numPages }, (_, i) => i + 1);

  try {
    const pages = await mapWithConcurrency(
      pageNums,
      getOptimalConcurrency(4),
      async (pageNum) => {
        const page = await doc.getPage(pageNum);
        const viewport = page.getViewport({ scale: 1 });
        const textContent = await page.getTextContent();
        const items: PdfStructuredTextItem[] = [];

        for (const rawItem of textContent.items) {
          if (!("str" in rawItem)) continue;
          const str = rawItem.str ?? "";
          if (!str.trim()) continue;
          const tr = Array.isArray(rawItem.transform) ? rawItem.transform : [12, 0, 0, 12, 0, 0];
          const fontSize = Math.max(6, Math.hypot(tr[0] ?? 12, tr[1] ?? 0) || Math.abs(tr[3] ?? 12) || 12);
          items.push({
            str,
            x: Number(tr[4] ?? 0),
            y: Number(tr[5] ?? 0),
            width: Number(rawItem.width ?? 0),
            fontSize,
          });
        }

        page.cleanup();
        return {
          pageNumber: pageNum,
          widthPt: Math.round(viewport.width),
          heightPt: Math.round(viewport.height),
          items,
        };
      },
      (done, total) => onProgress?.(Math.round((done / total) * 100))
    );

    const totalCharacters = pages.reduce(
      (sum, page) =>
        sum + page.items.reduce((s, item) => s + item.str.replace(/\s+/g, "").length, 0),
      0
    );
    return { pages, totalCharacters };
  } finally {
    await loadingTask.destroy();
  }
}

export function buildHtmlFromExtractedPages(pages: string[], title = "Converted Document"): string {
  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const sections = pages
    .map((pageText, idx) => {
      const paragraphs = pageText
        .split(/\n{2,}|\n/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => `    <p>${escapeHtml(p)}</p>`)
        .join("\n");
      return `  <section data-page="${idx + 1}">\n    <h2>Page ${idx + 1}</h2>\n${
        paragraphs || "    <p><em>(No selectable text on this page)</em></p>"
      }\n  </section>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: system-ui, sans-serif; line-height: 1.6; max-width: 780px; margin: 2rem auto; padding: 0 1rem; color: #101C35; }
    section { margin-bottom: 2rem; padding-bottom: 1.5rem; border-bottom: 1px solid #DCEBFF; }
    h2 { font-size: 1.125rem; color: #073BFA; }
  </style>
</head>
<body>
${sections}
</body>
</html>`;
}

export async function convertPdfToImages(
  buffer: Uint8Array,
  options: {
    format: "jpeg" | "png" | "webp";
    scale: number;
    quality: number;
    baseName: string;
    onProgress?: (percent: number) => void;
  }
): Promise<Array<{ filename: string; blob: Blob }>> {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: buffer.slice() });
  const doc = await loadingTask.promise;
  const mime =
    options.format === "png"
      ? "image/png"
      : options.format === "webp"
      ? "image/webp"
      : "image/jpeg";
  const ext = options.format === "jpeg" ? "jpg" : options.format;
  const pageNums = Array.from({ length: doc.numPages }, (_, i) => i + 1);

  try {
    return await mapWithConcurrency(
      pageNums,
      getOptimalConcurrency(4),
      async (pageNum) => {
        const page = await doc.getPage(pageNum);
        const viewport = page.getViewport({ scale: options.scale });
        const w = Math.max(1, Math.round(viewport.width));
        const h = Math.max(1, Math.round(viewport.height));
        const { canvas, ctx } = createRenderSurface(w, h);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
        await page.render({
          canvasContext: ctx as unknown as CanvasRenderingContext2D,
          viewport,
          canvas: canvas as unknown as HTMLCanvasElement,
        }).promise;
        page.cleanup();
        const blob = await surfaceToBlob(canvas, mime, options.quality);
        return {
          filename: `${options.baseName}-page-${String(pageNum).padStart(2, "0")}.${ext}`,
          blob,
        };
      },
      (done, total) => options.onProgress?.(Math.round((done / total) * 100))
    );
  } finally {
    await loadingTask.destroy();
  }
}

async function rasterizePdfToJpegBytes(
  buffer: Uint8Array,
  scale: number,
  quality: number,
  onProgress?: (percent: number) => void
): Promise<Uint8Array> {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: buffer.slice() });
  const doc = await loadingTask.promise;
  const pageNums = Array.from({ length: doc.numPages }, (_, i) => i + 1);

  try {
    const rendered = await mapWithConcurrency(
      pageNums,
      getOptimalConcurrency(4),
      async (pageNum) => {
        const page = await doc.getPage(pageNum);
        const baseVp = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale });
        const w = Math.max(1, Math.round(vp.width));
        const h = Math.max(1, Math.round(vp.height));
        const { canvas, ctx } = createRenderSurface(w, h);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
        await page.render({
          canvasContext: ctx as unknown as CanvasRenderingContext2D,
          viewport: vp,
          canvas: canvas as unknown as HTMLCanvasElement,
        }).promise;
        page.cleanup();
        const blob = await surfaceToBlob(canvas, "image/jpeg", quality);
        return {
          jpegBytes: new Uint8Array(await blob.arrayBuffer()),
          widthPt: baseVp.width,
          heightPt: baseVp.height,
        };
      },
      (done, total) => onProgress?.(Math.round((done / total) * 100))
    );
    return buildPdfFromRenderedPageImages(rendered);
  } finally {
    await loadingTask.destroy();
  }
}

export type CompressPdfPreset =
  | "extreme"
  | "recommended"
  | "less"
  | "structural"
  | "print"
  | "email"
  | "web";

function normalizeCompressPreset(
  preset: CompressPdfPreset
): "extreme" | "recommended" | "less" | "structural" {
  if (preset === "web") return "extreme";
  if (preset === "email") return "recommended";
  if (preset === "print") return "less";
  return preset;
}

async function optimizePdfEmbeddedMedia(
  buffer: Uint8Array,
  options: { maxDimension: number; quality: number; stripMetadata: boolean }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(buffer, {
    ignoreEncryption: true,
    updateMetadata: false,
  });

  if (options.stripMetadata) {
    doc.catalog.delete(PDFName.of("Metadata"));
    doc.catalog.delete(PDFName.of("PieceInfo"));
    for (const page of doc.getPages()) {
      page.node.delete(PDFName.of("Thumb"));
      page.node.delete(PDFName.of("PieceInfo"));
    }
  }

  const canRaster =
    typeof createImageBitmap !== "undefined" || typeof document !== "undefined";

  if (canRaster) {
    const entries = doc.context.enumerateIndirectObjects();
    for (const [ref, obj] of entries) {
      if (!(obj instanceof PDFRawStream)) continue;
      const subtype = obj.dict.lookup(PDFName.of("Subtype"));
      const filter = obj.dict.lookup(PDFName.of("Filter"));
      if (subtype !== PDFName.of("Image") || filter !== PDFName.of("DCTDecode")) {
        continue;
      }
      if (
        obj.dict.has(PDFName.of("SMask")) ||
        obj.dict.has(PDFName.of("Mask")) ||
        obj.dict.has(PDFName.of("Decode"))
      ) {
        continue;
      }
      const colorSpace = obj.dict.lookup(PDFName.of("ColorSpace"));
      const isSupportedColor =
        colorSpace === PDFName.of("DeviceRGB") ||
        colorSpace === PDFName.of("DeviceGray") ||
        colorSpace === undefined;
      if (!isSupportedColor || obj.contents.length < 8 * 1024) {
        continue;
      }

      try {
        const blob = new Blob([new Uint8Array(obj.contents)], {
          type: "image/jpeg",
        });
        const bitmap = await createImageBitmap(blob);
        try {
          const maxSide = Math.max(bitmap.width, bitmap.height);
          const ratio =
            maxSide > options.maxDimension ? options.maxDimension / maxSide : 1;
          const targetW = Math.max(1, Math.round(bitmap.width * ratio));
          const targetH = Math.max(1, Math.round(bitmap.height * ratio));

          const { canvas, ctx } = createRenderSurface(targetW, targetH);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.drawImage(
            bitmap as CanvasImageSource,
            0,
            0,
            targetW,
            targetH
          );
          const reencoded = await surfaceToBlob(
            canvas,
            "image/jpeg",
            options.quality
          );
          const nextBytes = new Uint8Array(await reencoded.arrayBuffer());
          if (nextBytes.length < obj.contents.length * 0.9) {
            obj.dict.set(PDFName.of("Width"), doc.context.obj(targetW));
            obj.dict.set(PDFName.of("Height"), doc.context.obj(targetH));
            obj.dict.set(PDFName.of("ColorSpace"), PDFName.of("DeviceRGB"));
            obj.dict.set(PDFName.of("BitsPerComponent"), doc.context.obj(8));
            obj.dict.set(PDFName.of("Filter"), PDFName.of("DCTDecode"));
            obj.dict.delete(PDFName.of("DecodeParms"));
            obj.dict.set(
              PDFName.of("Length"),
              doc.context.obj(nextBytes.length)
            );
            doc.context.assign(ref, PDFRawStream.of(obj.dict, nextBytes));
          }
        } finally {
          bitmap.close();
        }
      } catch {
        // Leave unsupported or malformed image streams untouched
      }
    }
  }

  return doc.save({ useObjectStreams: true, objectsPerTick: 100 });
}

export async function compressPdfWithPreset(
  buffer: Uint8Array,
  preset: CompressPdfPreset,
  onProgress?: (percent: number) => void
): Promise<{ bytes: Uint8Array; note?: string }> {
  const mode = normalizeCompressPreset(preset);

  if (mode === "structural") {
    onProgress?.(35);
    const workerOut = await runPdfWorkerJob({
      type: "structural-compress",
      buffer: buffer.slice().buffer,
    });
    const workerBytes = workerOut.bytes ?? buffer;
    const inPlace = await optimizePdfEmbeddedMedia(workerBytes, {
      maxDimension: 2200,
      quality: 0.85,
      stripMetadata: true,
    }).catch(() => workerBytes);
    const best =
      inPlace.length < workerBytes.length ? inPlace : workerBytes;
    const finalBytes = best.length < buffer.length ? best : buffer;
    onProgress?.(100);
    return {
      bytes: finalBytes,
      note: "Reduced extra file data while keeping all text sharp and selectable.",
    };
  }

  const inPlaceSettings =
    mode === "extreme"
      ? { maxDimension: 1050, quality: 0.45, stripMetadata: true }
      : mode === "recommended"
      ? { maxDimension: 1450, quality: 0.62, stripMetadata: true }
      : { maxDimension: 2000, quality: 0.82, stripMetadata: true };

  onProgress?.(12);
  let best = buffer;
  try {
    const structural = await optimizePdfEmbeddedMedia(buffer, inPlaceSettings);
    if (structural.length < best.length) {
      best = structural;
    }
  } catch {
    // Continue with adaptive page re-encoding
  }

  // If vector/media-in-place optimization already achieved strong savings, keep selectable text intact
  const inPlaceSavingsThreshold =
    mode === "extreme" ? 0.55 : mode === "recommended" ? 0.66 : 0.86;
  if (best.length <= buffer.length * inPlaceSavingsThreshold) {
    onProgress?.(100);
    return {
      bytes: best,
      note: "Compressed embedded media and file structure while keeping text crisp and selectable.",
    };
  }

  // Tight multi-pass adaptive optimization for dense vector/scanned PDFs
  const passes =
    mode === "extreme"
      ? [
          { scale: 0.92, quality: 0.42 },
          { scale: 0.78, quality: 0.34 },
        ]
      : mode === "recommended"
      ? [
          { scale: 1.05, quality: 0.50 },
          { scale: 0.9, quality: 0.42 },
        ]
      : [{ scale: 1.45, quality: 0.78 }];

  const targetAcceptRatio =
    mode === "extreme" ? 0.48 : mode === "recommended" ? 0.62 : 0.82;

  for (let i = 0; i < passes.length; i++) {
    const attempt = await rasterizePdfToJpegBytes(
      buffer,
      passes[i].scale,
      passes[i].quality,
      (p) =>
        onProgress?.(
          Math.min(98, 20 + Math.round(((i + p / 100) / passes.length) * 78))
        )
    );
    if (attempt.length < best.length) {
      best = attempt;
    }
    if (best.length <= buffer.length * targetAcceptRatio) {
      break;
    }
  }

  onProgress?.(100);
  return {
    bytes: best,
    note:
      best === buffer
        ? "This PDF is already maximally compact."
        : best.length < buffer.length
        ? undefined
        : "Kept the smallest valid output without inflating file size.",
  };
}

export async function reducePdfToTargetKb(
  buffer: Uint8Array,
  targetKb: number,
  onProgress?: (percent: number) => void
): Promise<{ bytes: Uint8Array; reachedTarget: boolean }> {
  const targetBytes = Math.max(10 * 1024, Math.round(targetKb * 1024));
  if (buffer.length <= targetBytes) {
    onProgress?.(100);
    return { bytes: buffer, reachedTarget: true };
  }

  onProgress?.(10);
  let smallest = buffer;

  // Try vector-preserving media recompression first before rasterizing
  try {
    const inPlace = await optimizePdfEmbeddedMedia(buffer, {
      maxDimension: 1300,
      quality: 0.58,
      stripMetadata: true,
    });
    if (inPlace.length < smallest.length) {
      smallest = inPlace;
    }
    if (smallest.length <= targetBytes) {
      onProgress?.(100);
      return { bytes: smallest, reachedTarget: true };
    }
  } catch {
    // Proceed to adaptive raster ladder
  }

  const allSteps = [
    { scale: 1.35, quality: 0.68 },
    { scale: 1.15, quality: 0.56 },
    { scale: 1.0, quality: 0.46 },
    { scale: 0.88, quality: 0.36 },
    { scale: 0.76, quality: 0.28 },
    { scale: 0.64, quality: 0.22 },
    { scale: 0.52, quality: 0.16 },
  ];

  // Jump directly to an appropriate starting pass based on required reduction ratio
  const ratio = targetBytes / buffer.length;
  const startIndex =
    ratio < 0.15 ? 4 : ratio < 0.28 ? 3 : ratio < 0.45 ? 2 : ratio < 0.68 ? 1 : 0;
  const steps = allSteps.slice(startIndex);

  for (let idx = 0; idx < steps.length; idx++) {
    const attempt = await rasterizePdfToJpegBytes(
      buffer,
      steps[idx].scale,
      steps[idx].quality,
      (p) =>
        onProgress?.(
          Math.min(98, 15 + Math.round(((idx + p / 100) / steps.length) * 85))
        )
    );
    if (attempt.length < smallest.length) {
      smallest = attempt;
    }
    if (attempt.length <= targetBytes) {
      onProgress?.(100);
      return { bytes: attempt, reachedTarget: true };
    }
  }

  onProgress?.(100);
  return {
    bytes: smallest,
    reachedTarget: smallest.length <= targetBytes,
  };
}

export async function analyzePdfHealth(buffer: Uint8Array): Promise<PdfHealthReport> {
  let isEncrypted = false;
  let structuralValid = false;
  const warnings: string[] = [];

  try {
    await PDFDocument.load(buffer);
    structuralValid = true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes("encrypt")) {
      isEncrypted = true;
      warnings.push("Document is password-encrypted.");
    } else {
      warnings.push(`Strict parser warning: ${msg}`);
    }
  }

  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: buffer.slice() });
  let doc;
  try {
    doc = await loadingTask.promise;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await loadingTask.destroy().catch(() => {});
    return {
      pageCount: 0,
      isEncrypted: isEncrypted || msg.toLowerCase().includes("password"),
      structuralValid: false,
      searchablePages: 0,
      scannedOnlyPages: 0,
      fontsDetected: [],
      pageDimensions: [],
      warnings: [...warnings, `Could not open PDF stream: ${msg}`],
    };
  }

  try {
    const pageNums = Array.from({ length: doc.numPages }, (_, i) => i + 1);
    const pageReports = await mapWithConcurrency(
      pageNums,
      getOptimalConcurrency(4),
      async (pageNum) => {
        const page = await doc.getPage(pageNum);
        const vp = page.getViewport({ scale: 1 });
        const text = await page.getTextContent();
        const charCount = text.items
          .map((it) => ("str" in it ? it.str : ""))
          .join("")
          .replace(/\s+/g, "").length;

        const fonts: string[] = [];
        if (text.styles) {
          for (const style of Object.values(text.styles)) {
            if (style?.fontFamily) fonts.push(style.fontFamily);
          }
        }
        page.cleanup();
        return {
          page: pageNum,
          widthPt: Math.round(vp.width),
          heightPt: Math.round(vp.height),
          isSearchable: charCount > 0,
          fonts,
        };
      }
    );

    const fonts = new Set<string>();
    const pageDimensions: Array<{ page: number; widthPt: number; heightPt: number }> = [];
    let searchablePages = 0;
    let scannedOnlyPages = 0;

    for (const pr of pageReports) {
      pageDimensions.push({ page: pr.page, widthPt: pr.widthPt, heightPt: pr.heightPt });
      if (pr.isSearchable) searchablePages += 1;
      else scannedOnlyPages += 1;
      for (const f of pr.fonts) fonts.add(f);
    }

    if (scannedOnlyPages > 0 && searchablePages === 0) {
      warnings.push("All pages appear to be scanned images with no searchable text layer.");
    } else if (scannedOnlyPages > 0) {
      warnings.push(`${scannedOnlyPages} page(s) have no extractable text layer.`);
    }

    return {
      pageCount: doc.numPages,
      isEncrypted,
      structuralValid,
      searchablePages,
      scannedOnlyPages,
      fontsDetected: Array.from(fonts),
      pageDimensions,
      warnings,
    };
  } finally {
    await loadingTask.destroy();
  }
}

export interface RedactionBoxRatio {
  x: number;
  y: number;
  w: number;
  h: number;
}

export async function redactPdfPermanently(
  buffer: Uint8Array,
  boxesByPage: Record<number, RedactionBoxRatio[]>,
  stripMetadata = true,
  onProgress?: (percent: number) => void
): Promise<Uint8Array> {
  const hasAnyBox = Object.values(boxesByPage).some((arr) => arr.length > 0);
  if (!hasAnyBox) {
    throw new Error("Draw at least one redaction box on a page before applying.");
  }

  let srcDoc: PDFDocument;
  try {
    srcDoc = await PDFDocument.load(buffer);
  } catch {
    throw new Error(
      "Cannot guarantee true redaction on encrypted or structurally unreadable PDFs. Unlock or repair the PDF first."
    );
  }

  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: buffer.slice() });
  const renderDoc = await loadingTask.promise;
  const outDoc = await PDFDocument.create();

  try {
    const total = renderDoc.numPages;
    const indices = Array.from({ length: total }, (_, i) => i);

    const renderedPngs = await mapWithConcurrency(
      indices,
      getOptimalConcurrency(4),
      async (idx) => {
        const boxes = boxesByPage[idx] ?? [];
        if (boxes.length === 0) return null;

        const page = await renderDoc.getPage(idx + 1);
        const baseVp = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: 2.2 });
        const w = Math.max(1, Math.round(vp.width));
        const h = Math.max(1, Math.round(vp.height));
        const { canvas, ctx } = createRenderSurface(w, h);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
        await page.render({
          canvasContext: ctx as unknown as CanvasRenderingContext2D,
          viewport: vp,
          canvas: canvas as unknown as HTMLCanvasElement,
        }).promise;
        page.cleanup();

        ctx.fillStyle = "#000000";
        for (const box of boxes) {
          ctx.fillRect(
            Math.round(box.x * w),
            Math.round(box.y * h),
            Math.max(4, Math.round(box.w * w)),
            Math.max(4, Math.round(box.h * h))
          );
        }

        const pngBlob = await surfaceToBlob(canvas, "image/png");
        return {
          pngBytes: new Uint8Array(await pngBlob.arrayBuffer()),
          widthPt: baseVp.width,
          heightPt: baseVp.height,
        };
      },
      (done, all) => onProgress?.(Math.round((done / all) * 90))
    );

    for (let idx = 0; idx < total; idx++) {
      const rendered = renderedPngs[idx];
      if (!rendered) {
        const [copied] = await outDoc.copyPages(srcDoc, [idx]);
        outDoc.addPage(copied);
      } else {
        const embedded = await outDoc.embedPng(rendered.pngBytes);
        const newPage = outDoc.addPage([rendered.widthPt, rendered.heightPt]);
        newPage.drawImage(embedded, {
          x: 0,
          y: 0,
          width: rendered.widthPt,
          height: rendered.heightPt,
        });
      }
    }

    if (stripMetadata) {
      outDoc.setTitle("");
      outDoc.setAuthor("");
      outDoc.setSubject("");
      outDoc.setKeywords([]);
      outDoc.setCreator("");
      outDoc.setProducer("");
    }

    onProgress?.(100);
    return outDoc.save({ useObjectStreams: true });
  } finally {
    await loadingTask.destroy();
  }
}

export async function repairPdfBestEffortWithSalvage(
  buffer: Uint8Array,
  onProgress?: (percent: number) => void
): Promise<{ bytes: Uint8Array; method: "structural" | "visual-salvage"; pageCount: number }> {
  try {
    const res = await runPdfWorkerJob({
      type: "structural-repair",
      buffer: buffer.slice().buffer,
    });
    const structuralBytes = res.bytes ?? buffer;
    onProgress?.(100);
    return {
      bytes: structuralBytes,
      method: "structural",
      pageCount: res.pageCount ?? 0,
    };
  } catch {
    const pdfjs = await getPdfJs();
    const loadingTask = pdfjs.getDocument({ data: buffer.slice(), stopAtErrors: false });
    const doc = await loadingTask.promise;

    try {
      const pageNums = Array.from({ length: doc.numPages }, (_, i) => i + 1);
      const attempts = await mapWithConcurrency(
        pageNums,
        getOptimalConcurrency(4),
        async (pageNum) => {
          try {
            const page = await doc.getPage(pageNum);
            const baseVp = page.getViewport({ scale: 1 });
            const vp = page.getViewport({ scale: 1.8 });
            const w = Math.max(1, Math.round(vp.width));
            const h = Math.max(1, Math.round(vp.height));
            const { canvas, ctx } = createRenderSurface(w, h);
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, w, h);
            await page.render({
              canvasContext: ctx as unknown as CanvasRenderingContext2D,
              viewport: vp,
              canvas: canvas as unknown as HTMLCanvasElement,
            }).promise;
            page.cleanup();
            const blob = await surfaceToBlob(canvas, "image/jpeg", 0.88);
            return {
              jpegBytes: new Uint8Array(await blob.arrayBuffer()),
              widthPt: baseVp.width,
              heightPt: baseVp.height,
            };
          } catch {
            return null;
          }
        },
        (done, total) => onProgress?.(Math.round((done / total) * 100))
      );

      const salvaged = attempts.filter(
        (x): x is NonNullable<(typeof attempts)[number]> => x !== null
      );

      if (salvaged.length === 0) {
        throw new Error(
          "This PDF is too severely corrupted to recover any readable pages in the browser."
        );
      }

      const bytes = await buildPdfFromRenderedPageImages(salvaged);
      return { bytes, method: "visual-salvage", pageCount: salvaged.length };
    } finally {
      await loadingTask.destroy();
    }
  }
}

export async function renderPdfPagesForOcr(
  buffer: Uint8Array,
  maxPages = 20
): Promise<Array<{ pageNumber: number; blob: Blob }>> {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: buffer.slice() });
  const doc = await loadingTask.promise;
  const limit = Math.min(doc.numPages, maxPages);
  const pageNums = Array.from({ length: limit }, (_, i) => i + 1);

  try {
    return await mapWithConcurrency(
      pageNums,
      getOptimalConcurrency(4),
      async (pageNum) => {
        const page = await doc.getPage(pageNum);
        const vp = page.getViewport({ scale: 2.0 });
        const w = Math.max(1, Math.round(vp.width));
        const h = Math.max(1, Math.round(vp.height));
        const { canvas, ctx } = createRenderSurface(w, h);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
        await page.render({
          canvasContext: ctx as unknown as CanvasRenderingContext2D,
          viewport: vp,
          canvas: canvas as unknown as HTMLCanvasElement,
        }).promise;
        page.cleanup();
        const blob = await surfaceToBlob(canvas, "image/png");
        return { pageNumber: pageNum, blob };
      }
    );
  } finally {
    await loadingTask.destroy();
  }
}
