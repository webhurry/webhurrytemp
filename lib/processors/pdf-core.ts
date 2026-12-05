import {
  PDFDocument,
  PageSizes,
  StandardFonts,
  degrees,
  rgb,
} from "@cantoo/pdf-lib";

export interface PdfMetadataFields {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
}

const PAGE_SIZE_MAP: Record<"A4" | "Letter" | "Legal" | "A3" | "A5", [number, number]> = {
  A4: PageSizes.A4,
  Letter: PageSizes.Letter,
  Legal: PageSizes.Legal,
  A3: PageSizes.A3,
  A5: PageSizes.A5,
};

function ensureBytes(bytes: Uint8Array): void {
  if (!bytes || bytes.length === 0) {
    throw new Error("The provided PDF file is empty (0 bytes).");
  }
}

async function loadPdfStrict(bytes: Uint8Array): Promise<PDFDocument> {
  ensureBytes(bytes);
  try {
    return await PDFDocument.load(bytes);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes("encrypt")) {
      throw new Error(
        "This PDF is password-protected. Please unlock it first with its valid password using Unlock PDF."
      );
    }
    throw new Error(`Could not parse PDF document: ${msg}`);
  }
}

/**
 * Parses 1-based user page range strings like "1-3, 5, 7-9" into unique ordered 0-based page indices.
 */
export function parsePageRanges(input: string, totalPages: number): number[] {
  if (totalPages <= 0) return [];
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error("Please enter at least one page number or range (for example, 1-3, 5).");
  }

  const indices: number[] = [];
  const seen = new Set<number>();
  const tokens = trimmed.split(",").map((s) => s.trim()).filter(Boolean);

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const pageNum = Number(token);
      if (pageNum < 1 || pageNum > totalPages) {
        throw new Error(`Page ${pageNum} is out of range (document has ${totalPages} pages).`);
      }
      const idx = pageNum - 1;
      if (!seen.has(idx)) {
        seen.add(idx);
        indices.push(idx);
      }
      continue;
    }

    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(token);
    if (!rangeMatch) {
      throw new Error(`Invalid page range "${token}". Use formats like "1-3, 5".`);
    }

    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);
    if (start < 1 || end < 1 || start > totalPages || end > totalPages || start > end) {
      throw new Error(
        `Range "${token}" is invalid for a ${totalPages}-page document.`
      );
    }

    for (let p = start; p <= end; p++) {
      const idx = p - 1;
      if (!seen.has(idx)) {
        seen.add(idx);
        indices.push(idx);
      }
    }
  }

  return indices;
}

export async function mergePdfs(
  buffers: Uint8Array[],
  fileRotations?: number[]
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  if (buffers.length < 2) {
    throw new Error("Please select at least two PDF files to merge.");
  }

  const merged = await PDFDocument.create();
  for (let i = 0; i < buffers.length; i++) {
    const src = await loadPdfStrict(buffers[i]);
    const extraRotation = (((fileRotations?.[i] ?? 0) % 360) + 360) % 360;
    const copied = await merged.copyPages(src, src.getPageIndices());
    for (const page of copied) {
      if (extraRotation !== 0) {
        const current = page.getRotation().angle;
        page.setRotation(degrees((current + extraRotation) % 360));
      }
      merged.addPage(page);
    }
  }

  const bytes = await merged.save({ useObjectStreams: false });
  return { bytes, pageCount: merged.getPageCount() };
}

export async function splitPdf(
  buffer: Uint8Array,
  options: {
    mode: "ranges" | "interval" | "every";
    ranges?: string;
    interval?: number;
  }
): Promise<Array<{ nameSuffix: string; bytes: Uint8Array; pageCount: number }>> {
  const src = await loadPdfStrict(buffer);
  const totalPages = src.getPageCount();
  const groups: Array<{ suffix: string; indices: number[] }> = [];

  if (options.mode === "every") {
    for (let i = 0; i < totalPages; i++) {
      groups.push({ suffix: `page-${i + 1}`, indices: [i] });
    }
  } else if (options.mode === "interval") {
    const step = Math.max(1, Math.floor(options.interval ?? 1));
    for (let start = 0; start < totalPages; start += step) {
      const end = Math.min(totalPages, start + step);
      const indices: number[] = [];
      for (let i = start; i < end; i++) indices.push(i);
      groups.push({
        suffix: `pages-${start + 1}-to-${end}`,
        indices,
      });
    }
  } else {
    const rawGroups = (options.ranges ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawGroups.length === 0) {
      throw new Error("Enter comma-separated ranges such as 1-3, 4-6.");
    }
    rawGroups.forEach((groupText, idx) => {
      const indices = parsePageRanges(groupText, totalPages);
      groups.push({
        suffix: `part-${idx + 1}`,
        indices,
      });
    });
  }

  const outputs: Array<{ nameSuffix: string; bytes: Uint8Array; pageCount: number }> = [];
  for (const group of groups) {
    const outDoc = await PDFDocument.create();
    const pages = await outDoc.copyPages(src, group.indices);
    for (const p of pages) outDoc.addPage(p);
    const bytes = await outDoc.save({ useObjectStreams: true });
    outputs.push({
      nameSuffix: group.suffix,
      bytes,
      pageCount: outDoc.getPageCount(),
    });
  }
  return outputs;
}

export async function rotatePdf(
  buffer: Uint8Array,
  rotations: Record<number, number> | number
): Promise<Uint8Array> {
  const doc = await loadPdfStrict(buffer);
  const pages = doc.getPages();

  pages.forEach((page, idx) => {
    const delta = typeof rotations === "number" ? rotations : rotations[idx] ?? 0;
    if (delta !== 0) {
      const current = page.getRotation().angle;
      const nextAngle = ((current + delta) % 360 + 360) % 360;
      page.setRotation(degrees(nextAngle));
    }
  });

  return doc.save({ useObjectStreams: true });
}

export async function reorderPdfPages(
  buffer: Uint8Array,
  newOrderIndices: number[]
): Promise<Uint8Array> {
  const src = await loadPdfStrict(buffer);
  const total = src.getPageCount();
  if (newOrderIndices.length === 0) {
    throw new Error("At least one page must remain in the reordered PDF.");
  }
  for (const idx of newOrderIndices) {
    if (idx < 0 || idx >= total) {
      throw new Error(`Invalid page index ${idx + 1} for ${total}-page PDF.`);
    }
  }

  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, newOrderIndices);
  for (const page of copied) out.addPage(page);
  return out.save({ useObjectStreams: false });
}

export async function deletePdfPages(
  buffer: Uint8Array,
  indicesToDelete: number[]
): Promise<Uint8Array> {
  const src = await loadPdfStrict(buffer);
  const total = src.getPageCount();
  const deleteSet = new Set(indicesToDelete);
  const remaining = src.getPageIndices().filter((idx) => !deleteSet.has(idx));

  if (remaining.length === 0) {
    throw new Error("Cannot delete every page. At least 1 page must remain in the PDF.");
  }
  if (remaining.length === total) {
    throw new Error("Select at least one page to delete.");
  }

  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, remaining);
  for (const page of copied) out.addPage(page);
  return out.save({ useObjectStreams: false });
}

export async function extractPdfPages(
  buffer: Uint8Array,
  indicesToKeep: number[],
  separate = false
): Promise<Uint8Array[]> {
  const src = await loadPdfStrict(buffer);
  const total = src.getPageCount();
  if (indicesToKeep.length === 0) {
    throw new Error("Select at least one page to extract.");
  }
  for (const idx of indicesToKeep) {
    if (idx < 0 || idx >= total) {
      throw new Error(`Page ${idx + 1} is out of bounds.`);
    }
  }

  if (!separate) {
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, indicesToKeep);
    for (const p of copied) out.addPage(p);
    return [await out.save({ useObjectStreams: true })];
  }

  const results: Uint8Array[] = [];
  for (const idx of indicesToKeep) {
    const single = await PDFDocument.create();
    const [copied] = await single.copyPages(src, [idx]);
    single.addPage(copied);
    results.push(await single.save({ useObjectStreams: true }));
  }
  return results;
}

export async function duplicatePdfPages(
  buffer: Uint8Array,
  pageIndices: number[],
  copies: number,
  placement: "inline" | "end" = "inline"
): Promise<Uint8Array> {
  const src = await loadPdfStrict(buffer);
  const total = src.getPageCount();
  const safeCopies = Math.max(1, Math.min(20, Math.floor(copies)));
  const targetSet = new Set(pageIndices);

  if (targetSet.size === 0) {
    throw new Error("Select at least one page to duplicate.");
  }

  const order: number[] = [];
  if (placement === "inline") {
    for (let i = 0; i < total; i++) {
      order.push(i);
      if (targetSet.has(i)) {
        for (let c = 0; c < safeCopies; c++) order.push(i);
      }
    }
  } else {
    for (let i = 0; i < total; i++) order.push(i);
    for (const idx of pageIndices) {
      if (idx >= 0 && idx < total) {
        for (let c = 0; c < safeCopies; c++) order.push(idx);
      }
    }
  }

  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, order);
  for (const p of copied) out.addPage(p);
  return out.save({ useObjectStreams: false });
}

export async function cropPdfPages(
  buffer: Uint8Array,
  marginsPercent: { top: number; right: number; bottom: number; left: number },
  pageIndices?: number[]
): Promise<Uint8Array> {
  const doc = await loadPdfStrict(buffer);
  const pages = doc.getPages();
  const targetSet = pageIndices && pageIndices.length > 0 ? new Set(pageIndices) : null;

  const topPct = Math.max(0, Math.min(45, marginsPercent.top)) / 100;
  const rightPct = Math.max(0, Math.min(45, marginsPercent.right)) / 100;
  const bottomPct = Math.max(0, Math.min(45, marginsPercent.bottom)) / 100;
  const leftPct = Math.max(0, Math.min(45, marginsPercent.left)) / 100;

  if (leftPct + rightPct >= 0.9 || topPct + bottomPct >= 0.9) {
    throw new Error("Crop margins leave almost no visible page area. Reduce the margin percentages.");
  }

  pages.forEach((page, idx) => {
    if (targetSet && !targetSet.has(idx)) return;
    const box = page.getCropBox();
    const newX = box.x + box.width * leftPct;
    const newY = box.y + box.height * bottomPct;
    const newW = box.width * (1 - leftPct - rightPct);
    const newH = box.height * (1 - topPct - bottomPct);
    page.setCropBox(newX, newY, newW, newH);
    page.setMediaBox(newX, newY, newW, newH);
  });

  return doc.save({ useObjectStreams: true });
}

export async function resizePdfPages(
  buffer: Uint8Array,
  targetSize: "A4" | "Letter" | "Legal" | "A3" | "A5",
  orientation: "portrait" | "landscape" = "portrait"
): Promise<Uint8Array> {
  const src = await loadPdfStrict(buffer);
  const [baseW, baseH] = PAGE_SIZE_MAP[targetSize];
  const targetW = orientation === "portrait" ? Math.min(baseW, baseH) : Math.max(baseW, baseH);
  const targetH = orientation === "portrait" ? Math.max(baseW, baseH) : Math.min(baseW, baseH);

  const out = await PDFDocument.create();
  const srcPages = src.getPages();

  for (const srcPage of srcPages) {
    const embedded = await out.embedPage(srcPage);
    const newPage = out.addPage([targetW, targetH]);
    const scale = Math.min(targetW / embedded.width, targetH / embedded.height);
    const drawW = embedded.width * scale;
    const drawH = embedded.height * scale;
    newPage.drawPage(embedded, {
      x: (targetW - drawW) / 2,
      y: (targetH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  return out.save({ useObjectStreams: false });
}

export async function addPageNumbersToPdf(
  buffer: Uint8Array,
  options: {
    position: "bottom-center" | "bottom-right" | "bottom-left" | "top-center" | "top-right";
    format: "number" | "page-n" | "page-n-of-total";
    startFromPage: number;
    startNumber: number;
    fontSize: number;
    margin: number;
  }
): Promise<Uint8Array> {
  const doc = await loadPdfStrict(buffer);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;
  const startIdx = Math.max(0, options.startFromPage - 1);

  pages.forEach((page, idx) => {
    if (idx < startIdx) return;
    const displayNum = options.startNumber + (idx - startIdx);
    const displayTotal = options.startNumber + (total - 1 - startIdx);

    let label = `${displayNum}`;
    if (options.format === "page-n") label = `Page ${displayNum}`;
    if (options.format === "page-n-of-total") label = `Page ${displayNum} of ${displayTotal}`;

    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(label, options.fontSize);

    let x = (width - textWidth) / 2;
    if (options.position.endsWith("right")) x = width - textWidth - options.margin;
    if (options.position.endsWith("left")) x = options.margin;

    const y = options.position.startsWith("top")
      ? height - options.margin - options.fontSize
      : options.margin;

    page.drawText(label, {
      x: Math.max(12, x),
      y: Math.max(12, y),
      size: options.fontSize,
      font,
      color: rgb(0.06, 0.11, 0.21),
    });
  });

  return doc.save({ useObjectStreams: true });
}

export async function addWatermarkToPdf(
  buffer: Uint8Array,
  options: {
    type: "text" | "image";
    text?: string;
    imageBytes?: Uint8Array;
    imageMime?: "image/png" | "image/jpeg";
    opacity: number;
    rotationDeg: number;
    fontSize: number;
    tiled?: boolean;
  }
): Promise<Uint8Array> {
  const doc = await loadPdfStrict(buffer);
  const pages = doc.getPages();
  const opacity = Math.max(0.05, Math.min(1, options.opacity));

  if (options.type === "text") {
    const label = (options.text ?? "").trim();
    if (!label) throw new Error("Please enter watermark text.");
    const font = await doc.embedFont(StandardFonts.HelveticaBold);

    for (const page of pages) {
      const { width, height } = page.getSize();
      const textWidth = font.widthOfTextAtSize(label, options.fontSize);

      if (options.tiled) {
        const stepX = Math.max(180, textWidth + 70);
        const stepY = Math.max(140, options.fontSize * 3.5);
        for (let y = 40; y < height; y += stepY) {
          for (let x = 30; x < width; x += stepX) {
            page.drawText(label, {
              x,
              y,
              size: options.fontSize,
              font,
              color: rgb(0.06, 0.11, 0.21),
              opacity,
              rotate: degrees(options.rotationDeg),
            });
          }
        }
      } else {
        page.drawText(label, {
          x: Math.max(20, (width - textWidth) / 2),
          y: height / 2,
          size: options.fontSize,
          font,
          color: rgb(0.06, 0.11, 0.21),
          opacity,
          rotate: degrees(options.rotationDeg),
        });
      }
    }
  } else {
    if (!options.imageBytes || options.imageBytes.length === 0) {
      throw new Error("Please upload a PNG or JPG image for the watermark.");
    }
    const embedded =
      options.imageMime === "image/png"
        ? await doc.embedPng(options.imageBytes)
        : await doc.embedJpg(options.imageBytes);

    for (const page of pages) {
      const { width, height } = page.getSize();
      const maxW = width * 0.45;
      const scale = Math.min(1, maxW / embedded.width);
      const drawW = embedded.width * scale;
      const drawH = embedded.height * scale;

      page.drawImage(embedded, {
        x: (width - drawW) / 2,
        y: (height - drawH) / 2,
        width: drawW,
        height: drawH,
        opacity,
        rotate: degrees(options.rotationDeg),
      });
    }
  }

  return doc.save({ useObjectStreams: true });
}

export async function flattenPdfForm(
  buffer: Uint8Array
): Promise<{ bytes: Uint8Array; flattenedFieldCount: number }> {
  const doc = await loadPdfStrict(buffer);
  const form = doc.getForm();
  const fields = form.getFields();
  const count = fields.length;

  if (count > 0) {
    form.flatten();
  }

  const bytes = await doc.save({ useObjectStreams: true });
  return { bytes, flattenedFieldCount: count };
}

export async function protectPdf(
  buffer: Uint8Array,
  options: {
    userPassword: string;
    ownerPassword?: string;
    allowPrinting?: boolean;
    allowCopying?: boolean;
    allowModifying?: boolean;
  }
): Promise<Uint8Array> {
  if (!options.userPassword || options.userPassword.length < 3) {
    throw new Error("Please enter a password of at least 3 characters.");
  }

  const doc = await loadPdfStrict(buffer);
  doc.encrypt({
    userPassword: options.userPassword,
    ownerPassword: options.ownerPassword?.trim() || options.userPassword,
    algorithm: "AES-256",
    permissions: {
      printing: options.allowPrinting === false ? false : "highResolution",
      copying: options.allowCopying !== false,
      modifying: options.allowModifying === true,
      annotating: options.allowModifying === true,
      fillingForms: options.allowModifying === true,
      contentAccessibility: true,
      documentAssembly: options.allowModifying === true,
    },
  });

  return doc.save();
}

export async function unlockPdf(buffer: Uint8Array, password: string): Promise<Uint8Array> {
  ensureBytes(buffer);
  if (!password) {
    throw new Error("Please enter the PDF's current password.");
  }

  let src: PDFDocument;
  try {
    src = await PDFDocument.load(buffer, { password });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Could not decrypt PDF with the provided password. Verify the password and try again. (${msg})`
    );
  }

  const unlocked = await PDFDocument.create();
  const pages = await unlocked.copyPages(src, src.getPageIndices());
  for (const page of pages) unlocked.addPage(page);

  return unlocked.save({ useObjectStreams: true });
}

export async function readPdfMetadata(buffer: Uint8Array): Promise<PdfMetadataFields> {
  const doc = await loadPdfStrict(buffer);
  return {
    title: doc.getTitle() ?? "",
    author: doc.getAuthor() ?? "",
    subject: doc.getSubject() ?? "",
    keywords: doc.getKeywords() ?? "",
    creator: doc.getCreator() ?? "",
    producer: doc.getProducer() ?? "",
  };
}

export async function updatePdfMetadata(
  buffer: Uint8Array,
  fields: PdfMetadataFields
): Promise<Uint8Array> {
  const doc = await loadPdfStrict(buffer);
  doc.setTitle(fields.title);
  doc.setAuthor(fields.author);
  doc.setSubject(fields.subject);
  doc.setKeywords(
    fields.keywords
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );
  doc.setCreator(fields.creator);
  doc.setProducer(fields.producer);
  return doc.save({ useObjectStreams: true });
}

export async function repairPdfBestEffort(
  buffer: Uint8Array
): Promise<{ bytes: Uint8Array; method: "structural"; pageCount: number }> {
  ensureBytes(buffer);
  const src = await PDFDocument.load(buffer, {
    ignoreEncryption: true,
    throwOnInvalidObject: false,
    updateMetadata: false,
  });

  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, src.getPageIndices());
  for (const p of pages) out.addPage(p);
  const bytes = await out.save({ useObjectStreams: true });
  return { bytes, method: "structural", pageCount: out.getPageCount() };
}

export async function createPdfFromImages(
  images: Array<{ bytes: Uint8Array; mime: "image/jpeg" | "image/png" }>,
  options: {
    pageSize: "auto" | "A4" | "Letter";
    orientation: "auto" | "portrait" | "landscape";
    marginPt: number;
  }
): Promise<Uint8Array> {
  if (images.length === 0) {
    throw new Error("Please provide at least one image.");
  }

  const doc = await PDFDocument.create();

  for (const imgItem of images) {
    const embedded =
      imgItem.mime === "image/png"
        ? await doc.embedPng(imgItem.bytes)
        : await doc.embedJpg(imgItem.bytes);

    let pageW = embedded.width + options.marginPt * 2;
    let pageH = embedded.height + options.marginPt * 2;

    if (options.pageSize !== "auto") {
      const [stdW, stdH] = PAGE_SIZE_MAP[options.pageSize];
      const useLandscape =
        options.orientation === "landscape" ||
        (options.orientation === "auto" && embedded.width > embedded.height);
      pageW = useLandscape ? Math.max(stdW, stdH) : Math.min(stdW, stdH);
      pageH = useLandscape ? Math.min(stdW, stdH) : Math.max(stdW, stdH);
    }

    const page = doc.addPage([pageW, pageH]);
    const availW = Math.max(20, pageW - options.marginPt * 2);
    const availH = Math.max(20, pageH - options.marginPt * 2);
    const scale = Math.min(availW / embedded.width, availH / embedded.height);
    const drawW = embedded.width * scale;
    const drawH = embedded.height * scale;

    page.drawImage(embedded, {
      x: (pageW - drawW) / 2,
      y: (pageH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  return doc.save({ useObjectStreams: false });
}

export async function createPdfFromText(
  text: string,
  options: {
    pageSize: "A4" | "Letter";
    fontName: "Helvetica" | "TimesRoman" | "Courier";
    fontSize: number;
    marginPt: number;
  }
): Promise<Uint8Array> {
  if (!text.trim()) {
    throw new Error("Please enter or upload some text before creating a PDF.");
  }

  const doc = await PDFDocument.create();
  const fontMap = {
    Helvetica: StandardFonts.Helvetica,
    TimesRoman: StandardFonts.TimesRoman,
    Courier: StandardFonts.Courier,
  };
  const font = await doc.embedFont(fontMap[options.fontName]);
  const [pageW, pageH] = PAGE_SIZE_MAP[options.pageSize];
  const maxLineWidth = Math.max(100, pageW - options.marginPt * 2);
  const lineHeight = options.fontSize * 1.45;

  // Replace non-WinAnsi characters cleanly if standard Type1 font cannot encode them
  const safeText = text.replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "?");
  const paragraphs = safeText.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push("");
      continue;
    }
    const words = para.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, options.fontSize) <= maxLineWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }

  let page = doc.addPage([pageW, pageH]);
  let cursorY = pageH - options.marginPt - options.fontSize;

  for (const line of lines) {
    if (cursorY < options.marginPt) {
      page = doc.addPage([pageW, pageH]);
      cursorY = pageH - options.marginPt - options.fontSize;
    }
    if (line) {
      page.drawText(line, {
        x: options.marginPt,
        y: cursorY,
        size: options.fontSize,
        font,
        color: rgb(0.06, 0.11, 0.21),
      });
    }
    cursorY -= lineHeight;
  }

  return doc.save({ useObjectStreams: true });
}

export async function placeVisualSignatureOnPdf(
  buffer: Uint8Array,
  options: {
    pageIndex: number;
    signaturePngBytes: Uint8Array;
    xRatio: number;
    yRatioFromTop: number;
    widthRatio: number;
  }
): Promise<Uint8Array> {
  const doc = await loadPdfStrict(buffer);
  const pages = doc.getPages();
  if (options.pageIndex < 0 || options.pageIndex >= pages.length) {
    throw new Error("Target page is out of bounds.");
  }

  const page = pages[options.pageIndex];
  const { width, height } = page.getSize();
  const sigImage = await doc.embedPng(options.signaturePngBytes);

  const drawW = Math.max(40, width * Math.max(0.08, Math.min(0.6, options.widthRatio)));
  const drawH = (sigImage.height / sigImage.width) * drawW;

  const x = Math.max(8, Math.min(width - drawW - 8, options.xRatio * width));
  const y = Math.max(8, Math.min(height - drawH - 8, height - options.yRatioFromTop * height - drawH));

  page.drawImage(sigImage, {
    x,
    y,
    width: drawW,
    height: drawH,
  });

  return doc.save({ useObjectStreams: true });
}

export async function buildPdfFromRenderedPageImages(
  pages: Array<{ jpegBytes: Uint8Array; widthPt: number; heightPt: number }>,
  stripMetadata = false
): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  for (const p of pages) {
    const img = await out.embedJpg(p.jpegBytes);
    const page = out.addPage([p.widthPt, p.heightPt]);
    page.drawImage(img, {
      x: 0,
      y: 0,
      width: p.widthPt,
      height: p.heightPt,
    });
  }
  if (stripMetadata) {
    out.setTitle("");
    out.setAuthor("");
    out.setSubject("");
    out.setKeywords([]);
    out.setCreator("");
    out.setProducer("");
  }
  return out.save({ useObjectStreams: false });
}

export async function combineMixedCertificatesToPdf(
  items: Array<
    | { kind: "pdf"; bytes: Uint8Array }
    | { kind: "image"; bytes: Uint8Array; mime: "image/jpeg" | "image/png" }
  >,
  normalizeA4 = true
): Promise<Uint8Array> {
  if (items.length === 0) {
    throw new Error("Add at least one certificate image or PDF.");
  }

  const out = await PDFDocument.create();
  const [a4W, a4H] = PageSizes.A4;

  for (const item of items) {
    if (item.kind === "pdf") {
      const src = await loadPdfStrict(item.bytes);
      if (normalizeA4) {
        for (const p of src.getPages()) {
          const embedded = await out.embedPage(p);
          const page = out.addPage([a4W, a4H]);
          const scale = Math.min((a4W - 24) / embedded.width, (a4H - 24) / embedded.height);
          const w = embedded.width * scale;
          const h = embedded.height * scale;
          page.drawPage(embedded, {
            x: (a4W - w) / 2,
            y: (a4H - h) / 2,
            width: w,
            height: h,
          });
        }
      } else {
        const copied = await out.copyPages(src, src.getPageIndices());
        for (const p of copied) out.addPage(p);
      }
    } else {
      const img =
        item.mime === "image/png"
          ? await out.embedPng(item.bytes)
          : await out.embedJpg(item.bytes);
      const pageW = normalizeA4 ? a4W : img.width + 24;
      const pageH = normalizeA4 ? a4H : img.height + 24;
      const page = out.addPage([pageW, pageH]);
      const scale = Math.min((pageW - 24) / img.width, (pageH - 24) / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      page.drawImage(img, {
        x: (pageW - w) / 2,
        y: (pageH - h) / 2,
        width: w,
        height: h,
      });
    }
  }

  return out.save({ useObjectStreams: false });
}
