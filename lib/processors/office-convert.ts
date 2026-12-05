import JSZip from "jszip";
import { PDFDocument, StandardFonts, rgb } from "@cantoo/pdf-lib";
import {
  extractPdfStructuredPages,
  type PdfStructuredPage,
  type PdfStructuredTextItem,
} from "./pdf-render";

export type OfficePageSize = "A4" | "Letter";
export type OfficeOrientation = "auto" | "portrait" | "landscape";

export interface DocxRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

export type DocxBlock =
  | { kind: "heading"; level: 1 | 2 | 3; text: string; runs: DocxRun[] }
  | { kind: "paragraph"; text: string; runs: DocxRun[]; isBullet?: boolean }
  | { kind: "table"; rows: string[][] }
  | { kind: "image"; imageIndex: number; alt?: string }
  | { kind: "page-break" };

export interface ParsedDocxImage {
  id: string;
  filename: string;
  mimeType: string;
  bytes: Uint8Array;
}

export interface ParsedDocxModel {
  title: string;
  blocks: DocxBlock[];
  images: ParsedDocxImage[];
  warning?: string;
}

export interface ParsedSheetData {
  name: string;
  rows: string[][];
}

export interface ParsedWorkbookModel {
  sheets: ParsedSheetData[];
  warning?: string;
}

export interface ParsedPptxSlide {
  slideNumber: number;
  title: string;
  bullets: string[];
  tables: string[][][];
  notes: string;
  images: ParsedDocxImage[];
}

export interface ParsedPptxModel {
  slides: ParsedPptxSlide[];
  warning?: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function parseXmlDocument(xmlText: string): Document {
  if (typeof DOMParser === "undefined") {
    throw new Error("XML parser unavailable in this runtime environment.");
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "application/xml");
  return doc;
}

function childElements(parent: Element | Document | null | undefined, localName?: string): Element[] {
  if (!parent) return [];
  const out: Element[] = [];
  const children = parent.childNodes;
  for (let i = 0; i < children.length; i++) {
    const node = children[i];
    if (node.nodeType === 1) {
      const el = node as Element;
      if (!localName || el.localName === localName) {
        out.push(el);
      }
    }
  }
  return out;
}

function descendantsByLocalName(root: Element | Document | null | undefined, localName: string): Element[] {
  if (!root) return [];
  const all = (root as Element).getElementsByTagName ? (root as Element).getElementsByTagName("*") : [];
  const out: Element[] = [];
  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    if (el.localName === localName) out.push(el);
  }
  return out;
}

function firstChildLocal(parent: Element | null | undefined, localName: string): Element | undefined {
  return childElements(parent, localName)[0];
}

function guessImageMime(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "image/jpeg";
}

function hasOle2Header(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0 &&
    bytes[4] === 0xa1 &&
    bytes[5] === 0xb1 &&
    bytes[6] === 0x1a &&
    bytes[7] === 0xe1
  );
}

function extractReadableTextFromLegacyBinary(bytes: Uint8Array): string[] {
  // Best-effort extraction for legacy binary .doc/.xls/.ppt when OOXML ZIP is absent
  const asciiChunks: string[] = [];
  let buf = "";
  for (let i = 0; i < bytes.length; i++) {
    const c = bytes[i];
    if ((c >= 32 && c <= 126) || c === 9) {
      buf += String.fromCharCode(c);
    } else {
      if (buf.trim().length >= 5) asciiChunks.push(buf.trim());
      buf = "";
    }
  }
  if (buf.trim().length >= 5) asciiChunks.push(buf.trim());

  const noiseRe =
    /^(Root Entry|WordDocument|SummaryInformation|DocumentSummaryInformation|Times New Roman|Calibri|Cambria|Normal|Heading|Microsoft|Standard|Default Paragraph Font)/i;
  const filtered = asciiChunks
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length >= 6 && /[a-zA-Z0-9]{3}/.test(line) && !noiseRe.test(line));

  return filtered.slice(0, 400);
}

function stripRtfMarkup(raw: string): string[] {
  const clean = raw
    .replace(/\\par[d]?/g, "\n")
    .replace(/\\tab/g, "\t")
    .replace(/\{\\[^{}]*\}/g, "")
    .replace(/\\[a-zA-Z]+-?\d* ?/g, "")
    .replace(/[{}]/g, "");
  return clean
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

function stripHtmlToBlocks(raw: string): DocxBlock[] {
  const blocks: DocxBlock[] = [];
  if (typeof DOMParser !== "undefined") {
    const doc = new DOMParser().parseFromString(raw, "text/html");
    const walk = (el: Element) => {
      const tag = el.tagName.toLowerCase();
      if (tag === "h1" || tag === "h2" || tag === "h3") {
        const text = (el.textContent ?? "").trim();
        if (text) {
          blocks.push({
            kind: "heading",
            level: tag === "h1" ? 1 : tag === "h2" ? 2 : 3,
            text,
            runs: [{ text, bold: true }],
          });
        }
        return;
      }
      if (tag === "p" || tag === "li") {
        const text = (el.textContent ?? "").trim();
        if (text) {
          blocks.push({
            kind: "paragraph",
            text,
            runs: [{ text }],
            isBullet: tag === "li",
          });
        }
        return;
      }
      if (tag === "table") {
        const rows = Array.from(el.querySelectorAll("tr")).map((tr) =>
          Array.from(tr.querySelectorAll("th,td")).map((cell) => (cell.textContent ?? "").trim())
        );
        if (rows.length > 0) blocks.push({ kind: "table", rows });
        return;
      }
      for (const child of Array.from(el.children)) walk(child);
    };
    if (doc.body) walk(doc.body);
  }
  if (blocks.length === 0) {
    const plain = raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (plain) blocks.push({ kind: "paragraph", text: plain, runs: [{ text: plain }] });
  }
  return blocks;
}

export async function parseDocxBytes(bytes: Uint8Array, filename = "document.docx"): Promise<ParsedDocxModel> {
  const lower = filename.toLowerCase();

  if (lower.endsWith(".txt")) {
    const text = new TextDecoder().decode(bytes);
    const blocks: DocxBlock[] = text
      .split(/\r?\n/)
      .map((line) => line.trimEnd())
      .filter((line) => line.length > 0)
      .map((line) => ({ kind: "paragraph", text: line, runs: [{ text: line }] }));
    return { title: filename, blocks, images: [] };
  }

  if (lower.endsWith(".rtf")) {
    const lines = stripRtfMarkup(new TextDecoder().decode(bytes));
    return {
      title: filename,
      blocks: lines.map((l) => ({ kind: "paragraph", text: l, runs: [{ text: l }] })),
      images: [],
    };
  }

  if (lower.endsWith(".html") || lower.endsWith(".htm")) {
    const html = new TextDecoder().decode(bytes);
    return { title: filename, blocks: stripHtmlToBlocks(html), images: [] };
  }

  if (hasOle2Header(bytes)) {
    const lines = extractReadableTextFromLegacyBinary(bytes);
    return {
      title: filename,
      blocks: lines.map((l) => ({ kind: "paragraph", text: l, runs: [{ text: l }] })),
      images: [],
      warning:
        "Legacy binary .doc format detected. Readable text has been extracted; for exact layout preservation, save as modern .docx in Word or LibreOffice.",
    };
  }

  const zip = await JSZip.loadAsync(bytes);
  const docEntry = zip.file("word/document.xml");
  if (!docEntry) {
    throw new Error("Invalid Word (.docx) package: missing word/document.xml.");
  }

  const relMap = new Map<string, string>();
  const relsEntry = zip.file("word/_rels/document.xml.rels");
  if (relsEntry) {
    const relDoc = parseXmlDocument(await relsEntry.async("text"));
    for (const rel of descendantsByLocalName(relDoc, "Relationship")) {
      const id = rel.getAttribute("Id");
      const target = rel.getAttribute("Target");
      if (id && target) relMap.set(id, target);
    }
  }

  const images: ParsedDocxImage[] = [];
  const docXml = parseXmlDocument(await docEntry.async("text"));
  const body = descendantsByLocalName(docXml, "body")[0];
  const blocks: DocxBlock[] = [];

  const parseParagraph = async (pEl: Element): Promise<void> => {
    const pPr = firstChildLocal(pEl, "pPr");
    const pStyle = firstChildLocal(pPr, "pStyle")?.getAttribute("w:val")
      ?? firstChildLocal(pPr, "pStyle")?.getAttribute("val")
      ?? "";
    const numPr = firstChildLocal(pPr, "numPr");

    const runs: DocxRun[] = [];
    for (const child of childElements(pEl)) {
      if (child.localName === "r") {
        const rPr = firstChildLocal(child, "rPr");
        const bold = Boolean(firstChildLocal(rPr, "b") || firstChildLocal(rPr, "bCs"));
        const italic = Boolean(firstChildLocal(rPr, "i") || firstChildLocal(rPr, "iCs"));

        let textPart = "";
        for (const rChild of childElements(child)) {
          if (rChild.localName === "t") {
            textPart += rChild.textContent ?? "";
          } else if (rChild.localName === "tab") {
            textPart += "    ";
          } else if (rChild.localName === "br") {
            const brType = rChild.getAttribute("w:type") ?? rChild.getAttribute("type");
            if (brType === "page") {
              blocks.push({ kind: "page-break" });
            } else {
              textPart += "\n";
            }
          } else if (rChild.localName === "drawing" || rChild.localName === "pict") {
            for (const blip of descendantsByLocalName(rChild, "blip")) {
              const rId = blip.getAttribute("r:embed") ?? blip.getAttribute("embed");
              const target = rId ? relMap.get(rId) : undefined;
              if (target) {
                const normalized = target.startsWith("/") ? target.slice(1) : `word/${target.replace(/^\/+/, "")}`;
                const mediaFile = zip.file(normalized) ?? zip.file(target);
                if (mediaFile) {
                  const mediaBytes = new Uint8Array(await mediaFile.async("uint8array"));
                  const imageIndex = images.length;
                  images.push({
                    id: rId ?? `img-${imageIndex}`,
                    filename: normalized.split("/").pop() ?? `image-${imageIndex + 1}.png`,
                    mimeType: guessImageMime(normalized),
                    bytes: mediaBytes,
                  });
                  blocks.push({ kind: "image", imageIndex });
                }
              }
            }
          }
        }
        if (textPart) runs.push({ text: textPart, bold, italic });
      } else if (child.localName === "hyperlink") {
        for (const hRun of childElements(child, "r")) {
          const tText = descendantsByLocalName(hRun, "t")
            .map((t) => t.textContent ?? "")
            .join("");
          if (tText) runs.push({ text: tText });
        }
      }
    }

    const fullText = runs.map((r) => r.text).join("").trim();
    if (!fullText) return;

    const lowerStyle = pStyle.toLowerCase();
    if (lowerStyle.includes("title") || lowerStyle === "heading1" || lowerStyle === "1") {
      blocks.push({ kind: "heading", level: 1, text: fullText, runs });
    } else if (lowerStyle === "heading2" || lowerStyle === "2") {
      blocks.push({ kind: "heading", level: 2, text: fullText, runs });
    } else if (lowerStyle === "heading3" || lowerStyle === "3") {
      blocks.push({ kind: "heading", level: 3, text: fullText, runs });
    } else {
      blocks.push({
        kind: "paragraph",
        text: fullText,
        runs,
        isBullet: Boolean(numPr) || lowerStyle.includes("list"),
      });
    }
  };

  if (body) {
    for (const child of childElements(body)) {
      if (child.localName === "p") {
        await parseParagraph(child);
      } else if (child.localName === "tbl") {
        const rows: string[][] = [];
        for (const tr of childElements(child, "tr")) {
          const rowCells: string[] = [];
          for (const tc of childElements(tr, "tc")) {
            const paras = childElements(tc, "p")
              .map((p) =>
                descendantsByLocalName(p, "t")
                  .map((t) => t.textContent ?? "")
                  .join("")
                  .trim()
              )
              .filter(Boolean);
            rowCells.push(paras.join("\n"));
          }
          if (rowCells.some((c) => c.length > 0)) rows.push(rowCells);
        }
        if (rows.length > 0) blocks.push({ kind: "table", rows });
      }
    }
  }

  return { title: filename, blocks, images };
}

function parseDelimitedText(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(field.trim());
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      currentRow.push(field.trim());
      if (currentRow.some((c) => c.length > 0)) rows.push(currentRow);
      currentRow = [];
      field = "";
    } else {
      field += ch;
    }
  }
  currentRow.push(field.trim());
  if (currentRow.some((c) => c.length > 0)) rows.push(currentRow);
  return rows;
}

function colLettersToIndex(letters: string): number {
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, idx - 1);
}

function indexToColLetters(idx: number): string {
  let n = idx + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

export async function parseWorkbookBytes(bytes: Uint8Array, filename = "sheet.xlsx"): Promise<ParsedWorkbookModel> {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".csv") || lower.endsWith(".tsv")) {
    const raw = new TextDecoder().decode(bytes);
    const delimiter = lower.endsWith(".tsv") ? "\t" : ",";
    return {
      sheets: [{ name: filename, rows: parseDelimitedText(raw, delimiter) }],
    };
  }

  if (hasOle2Header(bytes)) {
    const lines = extractReadableTextFromLegacyBinary(bytes);
    return {
      sheets: [{ name: "Extracted Text", rows: lines.map((l) => [l]) }],
      warning:
        "Legacy binary .xls detected. Readable values are shown; for multi-sheet cell fidelity save as modern .xlsx or .csv.",
    };
  }

  const zip = await JSZip.loadAsync(bytes);
  const workbookEntry = zip.file("xl/workbook.xml");
  if (!workbookEntry) {
    throw new Error("Invalid Excel (.xlsx) package: missing xl/workbook.xml.");
  }

  const sharedStrings: string[] = [];
  const ssEntry = zip.file("xl/sharedStrings.xml");
  if (ssEntry) {
    const ssDoc = parseXmlDocument(await ssEntry.async("text"));
    for (const si of descendantsByLocalName(ssDoc, "si")) {
      const txt = descendantsByLocalName(si, "t")
        .map((t) => t.textContent ?? "")
        .join("");
      sharedStrings.push(txt);
    }
  }

  const relMap = new Map<string, string>();
  const wbRelsEntry = zip.file("xl/_rels/workbook.xml.rels");
  if (wbRelsEntry) {
    const relDoc = parseXmlDocument(await wbRelsEntry.async("text"));
    for (const rel of descendantsByLocalName(relDoc, "Relationship")) {
      const id = rel.getAttribute("Id");
      const target = rel.getAttribute("Target");
      if (id && target) relMap.set(id, target);
    }
  }

  const wbDoc = parseXmlDocument(await workbookEntry.async("text"));
  const sheetNodes = descendantsByLocalName(wbDoc, "sheet");
  const sheets: ParsedSheetData[] = [];

  for (let sIdx = 0; sIdx < sheetNodes.length; sIdx++) {
    const sheetEl = sheetNodes[sIdx];
    const name = sheetEl.getAttribute("name") ?? `Sheet ${sIdx + 1}`;
    const rId = sheetEl.getAttribute("r:id") ?? sheetEl.getAttribute("id");
    const target = rId ? relMap.get(rId) : undefined;
    const candidatePath = target
      ? target.startsWith("/")
        ? target.slice(1)
        : target.startsWith("xl/")
        ? target
        : `xl/${target.replace(/^\/+/, "")}`
      : `xl/worksheets/sheet${sIdx + 1}.xml`;

    const wsEntry = zip.file(candidatePath) ?? zip.file(`xl/worksheets/sheet${sIdx + 1}.xml`);
    if (!wsEntry) continue;

    const wsDoc = parseXmlDocument(await wsEntry.async("text"));
    const rowNodes = descendantsByLocalName(wsDoc, "row");
    const denseRows: string[][] = [];
    let maxCols = 0;

    for (const rowEl of rowNodes) {
      const rAttr = rowEl.getAttribute("r");
      const rowIndex = rAttr ? Math.max(0, Number(rAttr) - 1) : denseRows.length;
      while (denseRows.length <= rowIndex) denseRows.push([]);
      const rowArr = denseRows[rowIndex];

      for (const cellEl of childElements(rowEl, "c")) {
        const ref = cellEl.getAttribute("r") ?? "";
        const colMatch = /^([A-Z]+)/i.exec(ref);
        const colIdx = colMatch ? colLettersToIndex(colMatch[1].toUpperCase()) : rowArr.length;
        const cellType = cellEl.getAttribute("t") ?? "";
        let value = "";

        if (cellType === "inlineStr") {
          const isEl = firstChildLocal(cellEl, "is");
          value = descendantsByLocalName(isEl ?? cellEl, "t")
            .map((t) => t.textContent ?? "")
            .join("");
        } else {
          const vEl = firstChildLocal(cellEl, "v");
          const rawVal = vEl?.textContent ?? "";
          if (cellType === "s") {
            value = sharedStrings[Number(rawVal)] ?? rawVal;
          } else if (cellType === "b") {
            value = rawVal === "1" ? "TRUE" : "FALSE";
          } else {
            value = rawVal;
          }
        }

        while (rowArr.length <= colIdx) rowArr.push("");
        rowArr[colIdx] = value;
        if (colIdx + 1 > maxCols) maxCols = colIdx + 1;
      }
    }

    const cleaned = denseRows
      .filter((r) => r.some((c) => c.trim().length > 0))
      .map((r) => {
        const normalized = r.slice(0, maxCols);
        while (normalized.length < maxCols) normalized.push("");
        return normalized;
      });

    sheets.push({ name, rows: cleaned });
  }

  return { sheets };
}

export async function parsePptxBytes(bytes: Uint8Array, filename = "presentation.pptx"): Promise<ParsedPptxModel> {
  if (hasOle2Header(bytes)) {
    const lines = extractReadableTextFromLegacyBinary(bytes);
    return {
      slides: [
        {
          slideNumber: 1,
          title: filename,
          bullets: lines,
          tables: [],
          notes: "",
          images: [],
        },
      ],
      warning:
        "Legacy binary .ppt detected. Readable slide text was extracted; for exact slides & tables, save as modern .pptx.",
    };
  }

  const zip = await JSZip.loadAsync(bytes);
  const slideEntries = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const na = Number(/slide(\d+)\.xml/i.exec(a)?.[1] ?? 0);
      const nb = Number(/slide(\d+)\.xml/i.exec(b)?.[1] ?? 0);
      return na - nb;
    });

  if (slideEntries.length === 0) {
    throw new Error("Invalid PowerPoint (.pptx) package: no ppt/slides/slide*.xml files found.");
  }

  const slides: ParsedPptxSlide[] = [];

  for (let i = 0; i < slideEntries.length; i++) {
    const slidePath = slideEntries[i];
    const slideNumMatch = /slide(\d+)\.xml$/i.exec(slidePath);
    const slideNum = slideNumMatch ? Number(slideNumMatch[1]) : i + 1;
    const slideDoc = parseXmlDocument(await zip.file(slidePath)!.async("text"));

    // Resolve slide rels for images and notes
    const relsPath = `ppt/slides/_rels/slide${slideNum}.xml.rels`;
    const relMap = new Map<string, string>();
    let notesTarget: string | null = null;
    const relsEntry = zip.file(relsPath);
    if (relsEntry) {
      const relDoc = parseXmlDocument(await relsEntry.async("text"));
      for (const rel of descendantsByLocalName(relDoc, "Relationship")) {
        const id = rel.getAttribute("Id");
        const target = rel.getAttribute("Target");
        const type = rel.getAttribute("Type") ?? "";
        if (id && target) {
          relMap.set(id, target);
          if (type.includes("notesSlide")) notesTarget = target;
        }
      }
    }

    let title = "";
    const bullets: string[] = [];
    const tables: string[][][] = [];
    const slideImages: ParsedDocxImage[] = [];

    for (const sp of descendantsByLocalName(slideDoc, "sp")) {
      const ph = descendantsByLocalName(sp, "ph")[0];
      const phType = ph?.getAttribute("type") ?? "";
      const isTitleShape = phType === "title" || phType === "ctrTitle";

      const paragraphs = descendantsByLocalName(sp, "p")
        .map((p) =>
          descendantsByLocalName(p, "t")
            .map((t) => t.textContent ?? "")
            .join("")
            .trim()
        )
        .filter(Boolean);

      if (paragraphs.length === 0) continue;
      if (isTitleShape && !title) {
        title = paragraphs.join(" ");
      } else if (!title && bullets.length === 0 && paragraphs.length === 1 && paragraphs[0].length <= 90) {
        title = paragraphs[0];
      } else {
        bullets.push(...paragraphs);
      }
    }

    for (const tbl of descendantsByLocalName(slideDoc, "tbl")) {
      const rows: string[][] = [];
      for (const tr of childElements(tbl, "tr")) {
        const cells = childElements(tr, "tc").map((tc) =>
          descendantsByLocalName(tc, "t")
            .map((t) => t.textContent ?? "")
            .join("")
            .trim()
        );
        if (cells.some(Boolean)) rows.push(cells);
      }
      if (rows.length > 0) tables.push(rows);
    }

    for (const blip of descendantsByLocalName(slideDoc, "blip")) {
      const rId = blip.getAttribute("r:embed") ?? blip.getAttribute("embed");
      const target = rId ? relMap.get(rId) : undefined;
      if (target) {
        const normalized = target.startsWith("../")
          ? `ppt/${target.slice(3)}`
          : target.startsWith("/")
          ? target.slice(1)
          : `ppt/slides/${target}`;
        const mediaEntry = zip.file(normalized);
        if (mediaEntry) {
          const mediaBytes = new Uint8Array(await mediaEntry.async("uint8array"));
          slideImages.push({
            id: rId ?? `slide-${slideNum}-img-${slideImages.length}`,
            filename: normalized.split("/").pop() ?? "slide-image.png",
            mimeType: guessImageMime(normalized),
            bytes: mediaBytes,
          });
        }
      }
    }

    let notes = "";
    const notesPath = notesTarget
      ? notesTarget.startsWith("../")
        ? `ppt/${notesTarget.slice(3)}`
        : notesTarget
      : `ppt/notesSlides/notesSlide${slideNum}.xml`;
    const notesEntry = zip.file(notesPath);
    if (notesEntry) {
      const notesDoc = parseXmlDocument(await notesEntry.async("text"));
      notes = descendantsByLocalName(notesDoc, "t")
        .map((t) => t.textContent ?? "")
        .join(" ")
        .trim();
    }

    slides.push({
      slideNumber: slideNum,
      title: title || `Slide ${slideNum}`,
      bullets,
      tables,
      notes,
      images: slideImages,
    });
  }

  return { slides };
}

function getPageDimensionsPt(size: OfficePageSize, landscape: boolean): { w: number; h: number } {
  const base = size === "Letter" ? { w: 612, h: 792 } : { w: 595.28, h: 841.89 };
  return landscape ? { w: base.h, h: base.w } : base;
}

function sanitizeWinAnsi(text: string): string {
  return text.replace(/[^\x20-\x7E\xA0-\xFF]/g, " ");
}

function wrapTextCanvas(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const out: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      out.push("");
      continue;
    }
    let line = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${line} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
      } else {
        out.push(line);
        line = words[i];
      }
    }
    out.push(line);
  }
  return out;
}

async function blobToUint8(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

async function decodeImageForCanvas(image: ParsedDocxImage): Promise<{
  element: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
} | null> {
  if (typeof document === "undefined" || typeof URL === "undefined") return null;
  const blob = new Blob([new Uint8Array(image.bytes)], { type: image.mimeType });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image decode failed"));
      el.src = url;
    });
    return {
      element: img,
      width: img.naturalWidth || 1,
      height: img.naturalHeight || 1,
      cleanup: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    return null;
  }
}

async function renderCanvasPagesToPdf(
  canvases: HTMLCanvasElement[],
  pageWidthPt: number,
  pageHeightPt: number
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  for (const canvas of canvases) {
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Canvas PDF page export failed"))),
        "image/jpeg",
        0.93
      );
    });
    const jpgBytes = await blobToUint8(blob);
    const embedded = await pdf.embedJpg(jpgBytes);
    const page = pdf.addPage([pageWidthPt, pageHeightPt]);
    page.drawImage(embedded, { x: 0, y: 0, width: pageWidthPt, height: pageHeightPt });
  }
  return new Uint8Array(await pdf.save({ useObjectStreams: false }));
}

function getBrowser2dCanvas(wPx: number, hPx: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = wPx;
  canvas.height = hPx;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, wPx, hPx);
  return { canvas, ctx };
}

async function fallbackVectorTextPdf(
  titleLines: Array<{ text: string; heading?: boolean }>,
  pageWidthPt: number,
  pageHeightPt: number
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const margin = 44;
  const maxWidth = pageWidthPt - margin * 2;
  let page = pdf.addPage([pageWidthPt, pageHeightPt]);
  let y = pageHeightPt - margin;

  for (const item of titleLines) {
    const font = item.heading ? bold : regular;
    const size = item.heading ? 14 : 10.5;
    const safe = sanitizeWinAnsi(item.text);
    const words = safe.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= maxWidth) {
        current = next;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    if (lines.length === 0) lines.push("");

    for (const line of lines) {
      if (y < margin + 16) {
        page = pdf.addPage([pageWidthPt, pageHeightPt]);
        y = pageHeightPt - margin;
      }
      if (line) {
        page.drawText(line, {
          x: margin,
          y,
          size,
          font,
          color: rgb(0.08, 0.12, 0.22),
        });
      }
      y -= size * 1.45;
    }
    y -= item.heading ? 6 : 3;
  }

  return new Uint8Array(await pdf.save({ useObjectStreams: false }));
}

export async function convertWordToPdf(
  file: File,
  options: { pageSize?: OfficePageSize } = {}
): Promise<{ blob: Blob; pageCount: number; warning?: string }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const parsed = await parseDocxBytes(bytes, file.name);
  const dim = getPageDimensionsPt(options.pageSize ?? "A4", false);
  const scale = 2.0; // crisp 144 DPI vector-like canvas
  const wPx = Math.round(dim.w * scale);
  const hPx = Math.round(dim.h * scale);
  const firstSurface = getBrowser2dCanvas(wPx, hPx);

  if (!firstSurface) {
    const fallbackLines = parsed.blocks.flatMap((b) => {
      if (b.kind === "heading") return [{ text: b.text, heading: true }];
      if (b.kind === "paragraph") return [{ text: b.isBullet ? `• ${b.text}` : b.text }];
      if (b.kind === "table") return b.rows.map((r) => ({ text: r.join(" | ") }));
      return [];
    });
    const pdfBytes = await fallbackVectorTextPdf(
      fallbackLines.length > 0 ? fallbackLines : [{ text: parsed.title, heading: true }],
      dim.w,
      dim.h
    );
    const doc = await PDFDocument.load(pdfBytes);
    return {
      blob: new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }),
      pageCount: doc.getPageCount(),
      warning: parsed.warning,
    };
  }

  const canvases: HTMLCanvasElement[] = [firstSurface.canvas];
  let ctx = firstSurface.ctx;
  const margin = Math.round(48 * scale);
  const contentW = wPx - margin * 2;
  let y = margin;

  const newPage = () => {
    const next = getBrowser2dCanvas(wPx, hPx)!;
    canvases.push(next.canvas);
    ctx = next.ctx;
    y = margin;
  };

  for (const block of parsed.blocks) {
    if (block.kind === "page-break") {
      newPage();
      continue;
    }

    if (block.kind === "heading") {
      const fontSize = Math.round((block.level === 1 ? 20 : block.level === 2 ? 15.5 : 13) * scale);
      const lineH = Math.round(fontSize * 1.38);
      ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = "#0F172A";
      const lines = wrapTextCanvas(ctx, block.text, contentW);
      if (y + lines.length * lineH > hPx - margin) newPage();
      ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = "#0F172A";
      for (const line of lines) {
        if (y + lineH > hPx - margin) {
          newPage();
          ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
          ctx.fillStyle = "#0F172A";
        }
        ctx.fillText(line, margin, y + fontSize);
        y += lineH;
      }
      y += Math.round(8 * scale);
    } else if (block.kind === "paragraph") {
      const fontSize = Math.round(11 * scale);
      const lineH = Math.round(fontSize * 1.52);
      const indent = block.isBullet ? Math.round(16 * scale) : 0;
      const prefix = block.isBullet ? "•  " : "";
      const hasBold = block.runs.length > 0 && block.runs.every((r) => r.bold);
      const fontSpec = `${hasBold ? "700" : "400"} ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.font = fontSpec;
      ctx.fillStyle = "#1E293B";
      const lines = wrapTextCanvas(ctx, `${prefix}${block.text}`, contentW - indent);
      for (const line of lines) {
        if (y + lineH > hPx - margin) {
          newPage();
          ctx.font = fontSpec;
          ctx.fillStyle = "#1E293B";
        }
        ctx.fillText(line, margin + indent, y + fontSize);
        y += lineH;
      }
      y += Math.round(6 * scale);
    } else if (block.kind === "table") {
      const colCount = Math.max(1, ...block.rows.map((r) => r.length));
      const colW = contentW / colCount;
      const fontSize = Math.round(9.5 * scale);
      const pad = Math.round(6 * scale);
      const lineH = Math.round(fontSize * 1.35);

      for (let rIdx = 0; rIdx < block.rows.length; rIdx++) {
        const row = block.rows[rIdx];
        const cellLines = row.map((cell) => {
          ctx.font = `${rIdx === 0 ? "700" : "400"} ${fontSize}px system-ui, sans-serif`;
          return wrapTextCanvas(ctx, cell, colW - pad * 2);
        });
        const maxLines = Math.max(1, ...cellLines.map((l) => l.length));
        const rowH = maxLines * lineH + pad * 2;
        if (y + rowH > hPx - margin) newPage();

        for (let cIdx = 0; cIdx < colCount; cIdx++) {
          const cx = margin + cIdx * colW;
          ctx.fillStyle = rIdx === 0 ? "#EFF6FF" : rIdx % 2 === 1 ? "#FFFFFF" : "#F8FAFC";
          ctx.fillRect(cx, y, colW, rowH);
          ctx.strokeStyle = "#CBD5E1";
          ctx.lineWidth = Math.max(1, Math.round(0.8 * scale));
          ctx.strokeRect(cx, y, colW, rowH);

          ctx.fillStyle = "#0F172A";
          ctx.font = `${rIdx === 0 ? "700" : "400"} ${fontSize}px system-ui, sans-serif`;
          const lines = cellLines[cIdx] ?? [];
          lines.forEach((ln, lIdx) => {
            ctx.fillText(ln, cx + pad, y + pad + fontSize + lIdx * lineH);
          });
        }
        y += rowH;
      }
      y += Math.round(10 * scale);
    } else if (block.kind === "image") {
      const imgData = parsed.images[block.imageIndex];
      if (imgData) {
        const decoded = await decodeImageForCanvas(imgData);
        if (decoded) {
          try {
            const maxImgW = contentW;
            const maxImgH = Math.round((hPx - margin * 2) * 0.65);
            const ratio = Math.min(maxImgW / decoded.width, maxImgH / decoded.height, 1);
            const drawW = Math.round(decoded.width * ratio);
            const drawH = Math.round(decoded.height * ratio);
            if (y + drawH > hPx - margin) newPage();
            ctx.drawImage(decoded.element, margin, y, drawW, drawH);
            y += drawH + Math.round(10 * scale);
          } finally {
            decoded.cleanup();
          }
        }
      }
    }
  }

  const pdfBytes = await renderCanvasPagesToPdf(canvases, dim.w, dim.h);
  return {
    blob: new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }),
    pageCount: canvases.length,
    warning: parsed.warning,
  };
}

export async function convertExcelToPdf(
  file: File,
  options: { pageSize?: OfficePageSize; orientation?: OfficeOrientation } = {}
): Promise<{ blob: Blob; pageCount: number; sheetCount: number; warning?: string }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const parsed = await parseWorkbookBytes(bytes, file.name);
  const maxCols = Math.max(1, ...parsed.sheets.flatMap((s) => s.rows.map((r) => r.length)));
  const isLandscape =
    options.orientation === "landscape"
      ? true
      : options.orientation === "portrait"
      ? false
      : maxCols >= 6;

  const dim = getPageDimensionsPt(options.pageSize ?? "A4", isLandscape);
  const scale = 2.0;
  const wPx = Math.round(dim.w * scale);
  const hPx = Math.round(dim.h * scale);
  const firstSurface = getBrowser2dCanvas(wPx, hPx);

  if (!firstSurface) {
    const fallbackLines = parsed.sheets.flatMap((s) => [
      { text: s.name, heading: true },
      ...s.rows.map((r) => ({ text: r.join(" | ") })),
    ]);
    const pdfBytes = await fallbackVectorTextPdf(fallbackLines, dim.w, dim.h);
    const doc = await PDFDocument.load(pdfBytes);
    return {
      blob: new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }),
      pageCount: doc.getPageCount(),
      sheetCount: parsed.sheets.length,
      warning: parsed.warning,
    };
  }

  const canvases: HTMLCanvasElement[] = [firstSurface.canvas];
  let ctx = firstSurface.ctx;
  const margin = Math.round(32 * scale);
  const contentW = wPx - margin * 2;
  let y = margin;

  const newPage = () => {
    const next = getBrowser2dCanvas(wPx, hPx)!;
    canvases.push(next.canvas);
    ctx = next.ctx;
    y = margin;
  };

  for (let sIdx = 0; sIdx < parsed.sheets.length; sIdx++) {
    const sheet = parsed.sheets[sIdx];
    if (sIdx > 0) newPage();

    ctx.font = `700 ${Math.round(14 * scale)}px system-ui, sans-serif`;
    ctx.fillStyle = "#073BFA";
    ctx.fillText(sheet.name, margin, y + Math.round(14 * scale));
    y += Math.round(24 * scale);

    if (sheet.rows.length === 0) continue;
    const cols = Math.max(1, ...sheet.rows.map((r) => r.length));
    const colW = contentW / cols;
    const fontSize = Math.round((cols > 8 ? 7.5 : 9) * scale);
    const pad = Math.round(4 * scale);
    const lineH = Math.round(fontSize * 1.3);

    for (let rIdx = 0; rIdx < sheet.rows.length; rIdx++) {
      const row = sheet.rows[rIdx];
      const cellLines = Array.from({ length: cols }, (_, cIdx) => {
        ctx.font = `${rIdx === 0 ? "700" : "400"} ${fontSize}px system-ui, sans-serif`;
        return wrapTextCanvas(ctx, row[cIdx] ?? "", colW - pad * 2);
      });
      const maxLines = Math.max(1, ...cellLines.map((l) => l.length));
      const rowH = maxLines * lineH + pad * 2;
      if (y + rowH > hPx - margin) {
        newPage();
      }

      for (let cIdx = 0; cIdx < cols; cIdx++) {
        const cx = margin + cIdx * colW;
        ctx.fillStyle = rIdx === 0 ? "#E2E8F0" : rIdx % 2 === 1 ? "#FFFFFF" : "#F8FAFC";
        ctx.fillRect(cx, y, colW, rowH);
        ctx.strokeStyle = "#CBD5E1";
        ctx.lineWidth = Math.max(1, Math.round(0.75 * scale));
        ctx.strokeRect(cx, y, colW, rowH);

        ctx.fillStyle = "#0F172A";
        ctx.font = `${rIdx === 0 ? "700" : "400"} ${fontSize}px system-ui, sans-serif`;
        (cellLines[cIdx] ?? []).forEach((ln, lIdx) => {
          ctx.fillText(ln, cx + pad, y + pad + fontSize + lIdx * lineH);
        });
      }
      y += rowH;
    }
  }

  const pdfBytes = await renderCanvasPagesToPdf(canvases, dim.w, dim.h);
  return {
    blob: new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }),
    pageCount: canvases.length,
    sheetCount: parsed.sheets.length,
    warning: parsed.warning,
  };
}

export async function convertPptToPdf(
  file: File,
  options: { includeNotes?: boolean } = {}
): Promise<{ blob: Blob; slideCount: number; warning?: string }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const parsed = await parsePptxBytes(bytes, file.name);
  // Widescreen 16:9 slide PDF (960 x 540 pt)
  const slideWPt = 960;
  const slideHPt = 540;
  const scale = 1.6;
  const wPx = Math.round(slideWPt * scale);
  const hPx = Math.round(slideHPt * scale);

  const testSurface = getBrowser2dCanvas(wPx, hPx);
  if (!testSurface) {
    const lines = parsed.slides.flatMap((s) => [
      { text: `Slide ${s.slideNumber}: ${s.title}`, heading: true },
      ...s.bullets.map((b) => ({ text: `• ${b}` })),
    ]);
    const pdfBytes = await fallbackVectorTextPdf(lines, slideWPt, slideHPt);
    return {
      blob: new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }),
      slideCount: parsed.slides.length,
      warning: parsed.warning,
    };
  }

  const canvases: HTMLCanvasElement[] = [];

  for (let sIdx = 0; sIdx < parsed.slides.length; sIdx++) {
    const slide = parsed.slides[sIdx];
    const surface = sIdx === 0 ? testSurface : getBrowser2dCanvas(wPx, hPx)!;
    const { canvas, ctx } = surface;
    canvases.push(canvas);

    // Subtle header accent bar
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, wPx, Math.round(6 * scale));
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(0, Math.round(6 * scale), wPx, Math.round(78 * scale));

    const padX = Math.round(54 * scale);
    ctx.fillStyle = "#0F172A";
    ctx.font = `700 ${Math.round(24 * scale)}px system-ui, sans-serif`;
    const titleLines = wrapTextCanvas(ctx, slide.title, wPx - padX * 2).slice(0, 2);
    titleLines.forEach((ln, idx) => {
      ctx.fillText(ln, padX, Math.round((38 + idx * 28) * scale));
    });

    // Slide index badge
    ctx.fillStyle = "#64748B";
    ctx.font = `600 ${Math.round(12 * scale)}px system-ui, sans-serif`;
    ctx.fillText(`Slide ${slide.slideNumber}`, wPx - Math.round(92 * scale), hPx - Math.round(22 * scale));

    let y = Math.round(112 * scale);
    const hasImages = slide.images.length > 0;
    const textAreaW = hasImages ? Math.round((wPx - padX * 2) * 0.58) : wPx - padX * 2;

    const bulletFont = Math.round(16 * scale);
    const lineH = Math.round(bulletFont * 1.48);
    ctx.font = `400 ${bulletFont}px system-ui, sans-serif`;
    ctx.fillStyle = "#1E293B";

    for (const bullet of slide.bullets) {
      if (y > hPx - Math.round(75 * scale)) break;
      const lines = wrapTextCanvas(ctx, `•  ${bullet}`, textAreaW);
      for (const ln of lines) {
        if (y > hPx - Math.round(75 * scale)) break;
        ctx.fillText(ln, padX, y);
        y += lineH;
      }
      y += Math.round(6 * scale);
    }

    if (hasImages) {
      const decoded = await decodeImageForCanvas(slide.images[0]);
      if (decoded) {
        try {
          const imgBoxX = padX + textAreaW + Math.round(24 * scale);
          const imgBoxW = wPx - padX - imgBoxX;
          const imgBoxH = hPx - Math.round(170 * scale);
          const ratio = Math.min(imgBoxW / decoded.width, imgBoxH / decoded.height);
          const dw = Math.round(decoded.width * ratio);
          const dh = Math.round(decoded.height * ratio);
          ctx.drawImage(decoded.element, imgBoxX, Math.round(110 * scale), dw, dh);
        } finally {
          decoded.cleanup();
        }
      }
    }

    if (slide.tables.length > 0 && y < hPx - Math.round(110 * scale)) {
      const tbl = slide.tables[0];
      const cols = Math.max(1, ...tbl.map((r) => r.length));
      const colW = textAreaW / cols;
      const fSize = Math.round(11 * scale);
      const rowH = Math.round(24 * scale);
      for (let r = 0; r < tbl.length; r++) {
        if (y + rowH > hPx - Math.round(60 * scale)) break;
        for (let c = 0; c < cols; c++) {
          const cx = padX + c * colW;
          ctx.fillStyle = r === 0 ? "#E2E8F0" : "#FFFFFF";
          ctx.fillRect(cx, y, colW, rowH);
          ctx.strokeStyle = "#CBD5E1";
          ctx.strokeRect(cx, y, colW, rowH);
          ctx.fillStyle = "#0F172A";
          ctx.font = `${r === 0 ? "700" : "400"} ${fSize}px system-ui, sans-serif`;
          ctx.fillText((tbl[r][c] ?? "").slice(0, 42), cx + Math.round(6 * scale), y + Math.round(16 * scale));
        }
        y += rowH;
      }
    }

    if (options.includeNotes && slide.notes) {
      ctx.fillStyle = "#F1F5F9";
      ctx.fillRect(padX, hPx - Math.round(52 * scale), wPx - padX * 2, Math.round(32 * scale));
      ctx.fillStyle = "#475569";
      ctx.font = `400 ${Math.round(10.5 * scale)}px system-ui, sans-serif`;
      ctx.fillText(`Notes: ${slide.notes.slice(0, 120)}`, padX + Math.round(10 * scale), hPx - Math.round(32 * scale));
    }
  }

  const pdfBytes = await renderCanvasPagesToPdf(canvases, slideWPt, slideHPt);
  return {
    blob: new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }),
    slideCount: canvases.length,
    warning: parsed.warning,
  };
}

function groupPageItemsIntoRows(page: PdfStructuredPage): Array<{
  y: number;
  maxFontSize: number;
  items: PdfStructuredTextItem[];
}> {
  const sorted = [...page.items].sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: Array<{ y: number; maxFontSize: number; items: PdfStructuredTextItem[] }> = [];

  for (const item of sorted) {
    const existing = rows.find((r) => Math.abs(r.y - item.y) <= Math.max(4, item.fontSize * 0.45));
    if (existing) {
      existing.items.push(item);
      if (item.fontSize > existing.maxFontSize) existing.maxFontSize = item.fontSize;
    } else {
      rows.push({ y: item.y, maxFontSize: item.fontSize, items: [item] });
    }
  }

  for (const row of rows) {
    row.items.sort((a, b) => a.x - b.x);
  }
  return rows;
}

function clusterXColumns(rows: Array<{ items: PdfStructuredTextItem[] }>): number[] {
  const xs: number[] = [];
  for (const row of rows) {
    for (const item of row.items) xs.push(item.x);
  }
  xs.sort((a, b) => a - b);
  if (xs.length === 0) return [0];

  const anchors: number[] = [xs[0]];
  for (let i = 1; i < xs.length; i++) {
    if (xs[i] - anchors[anchors.length - 1] > 28) {
      anchors.push(xs[i]);
    }
  }
  return anchors;
}

function extractSheetRowsFromPdfPage(page: PdfStructuredPage): string[][] {
  const lineRows = groupPageItemsIntoRows(page);
  if (lineRows.length === 0) return [];
  const colAnchors = clusterXColumns(lineRows);

  return lineRows.map((row) => {
    const cells = new Array<string>(colAnchors.length).fill("");
    for (const item of row.items) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let c = 0; c < colAnchors.length; c++) {
        const dist = Math.abs(item.x - colAnchors[c]);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = c;
        }
      }
      cells[bestIdx] = cells[bestIdx] ? `${cells[bestIdx]} ${item.str.trim()}` : item.str.trim();
    }
    while (cells.length > 1 && !cells[cells.length - 1]) cells.pop();
    return cells;
  });
}

export async function buildDocxBlobFromBlocks(blocks: DocxBlock[]): Promise<Blob> {
  const zip = new JSZip();

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`
  );

  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );

  zip.file(
    "word/styles.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:rPr><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:before="240" w:after="120"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:before="200" w:after="80"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr>
  </w:style>
</w:styles>`
  );

  const bodyXmlParts = blocks.map((block) => {
    if (block.kind === "page-break") {
      return `<w:p><w:r><w:br w:type="page"/></w:r></w:p>`;
    }
    if (block.kind === "heading") {
      const styleId = block.level === 1 ? "Heading1" : "Heading2";
      return `<w:p><w:pPr><w:pStyle w:val="${styleId}"/></w:pPr><w:r><w:t xml:space="preserve">${escapeXml(block.text)}</w:t></w:r></w:p>`;
    }
    if (block.kind === "paragraph") {
      const text = block.isBullet ? `• ${block.text}` : block.text;
      return `<w:p><w:r><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
    }
    if (block.kind === "table") {
      const trs = block.rows
        .map(
          (row) =>
            `<w:tr>${row
              .map(
                (cell) =>
                  `<w:tc><w:p><w:r><w:t xml:space="preserve">${escapeXml(cell)}</w:t></w:r></w:p></w:tc>`
              )
              .join("")}</w:tr>`
        )
        .join("");
      return `<w:tbl><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideH w:val="single" w:sz="4" w:color="E2E8F0"/><w:insideV w:val="single" w:sz="4" w:color="E2E8F0"/></w:tblBorders></w:tblPr>${trs}</w:tbl>`;
    }
    return "";
  });

  zip.file(
    "word/document.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyXmlParts.join("\n    ")}
    <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr>
  </w:body>
</w:document>`
  );

  const uint8 = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  return new Blob([new Uint8Array(uint8)], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}

export async function buildXlsxBlobFromSheets(sheets: ParsedSheetData[]): Promise<Blob> {
  const safeSheets = sheets.length > 0 ? sheets : [{ name: "Sheet1", rows: [[""]] }];
  const zip = new JSZip();

  const sheetOverrides = safeSheets
    .map(
      (_, idx) =>
        `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join("\n  ");

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-officedocument.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheetOverrides}
</Types>`
  );

  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
  );

  zip.file(
    "xl/_rels/workbook.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  ${safeSheets
    .map(
      (_, idx) =>
        `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`
    )
    .join("\n  ")}
</Relationships>`
  );

  zip.file(
    "xl/styles.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><name val="Calibri"/></font>
  </fonts>
  <fills count="2">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
  </cellXfs>
</styleSheet>`
  );

  const usedNames = new Set<string>();
  const sheetXmlTags = safeSheets.map((s, idx) => {
    let baseName = s.name.replace(/[\[\]:*?\/\\]/g, " ").trim().slice(0, 28) || `Sheet${idx + 1}`;
    if (usedNames.has(baseName)) baseName = `${baseName.slice(0, 24)}_${idx + 1}`;
    usedNames.add(baseName);
    return `<sheet name="${escapeXml(baseName)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`;
  });

  zip.file(
    "xl/workbook.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${sheetXmlTags.join("\n    ")}
  </sheets>
</workbook>`
  );

  for (let sIdx = 0; sIdx < safeSheets.length; sIdx++) {
    const sheet = safeSheets[sIdx];
    const rowXml = sheet.rows
      .map((row, rIdx) => {
        const cellXml = row
          .map((rawCell, cIdx) => {
            const val = (rawCell ?? "").trim();
            if (!val) return "";
            const ref = `${indexToColLetters(cIdx)}${rIdx + 1}`;
            const numCandidate = val.replace(/,/g, "");
            if (rIdx > 0 && /^-?\d+(\.\d+)?$/.test(numCandidate) && !/^0\d/.test(numCandidate)) {
              return `<c r="${ref}"><v>${numCandidate}</v></c>`;
            }
            const styleAttr = rIdx === 0 ? ` s="1"` : "";
            return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t xml:space="preserve">${escapeXml(val)}</t></is></c>`;
          })
          .filter(Boolean)
          .join("");
        return `<row r="${rIdx + 1}">${cellXml}</row>`;
      })
      .join("\n    ");

    zip.file(
      `xl/worksheets/sheet${sIdx + 1}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>
    ${rowXml}
  </sheetData>
</worksheet>`
    );
  }

  const uint8 = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  return new Blob([new Uint8Array(uint8)], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export async function convertPdfToDocx(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ blob: Blob; pageCount: number; previewText: string }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const extracted = await extractPdfStructuredPages(bytes, onProgress);

  if (extracted.totalCharacters === 0) {
    throw new Error(
      "No selectable text was found in this PDF (it looks like a scanned image PDF). Try Hindi & English PDF Text Extractor (OCR) first."
    );
  }

  // Median body font size across document to detect headings reliably
  const allFontSizes = extracted.pages.flatMap((p) => p.items.map((i) => i.fontSize)).sort((a, b) => a - b);
  const medianFont = allFontSizes[Math.floor(allFontSizes.length / 2)] || 11;

  const blocks: DocxBlock[] = [];
  const previewLines: string[] = [];

  for (let pIdx = 0; pIdx < extracted.pages.length; pIdx++) {
    if (pIdx > 0) blocks.push({ kind: "page-break" });
    const rows = groupPageItemsIntoRows(extracted.pages[pIdx]);

    for (const row of rows) {
      const lineText = row.items.map((i) => i.str.trim()).filter(Boolean).join(" ").trim();
      if (!lineText) continue;
      previewLines.push(lineText);

      const isHeading = row.maxFontSize >= medianFont * 1.24 && lineText.length <= 120;
      if (isHeading) {
        blocks.push({
          kind: "heading",
          level: row.maxFontSize >= medianFont * 1.55 ? 1 : 2,
          text: lineText,
          runs: [{ text: lineText, bold: true }],
        });
      } else {
        blocks.push({
          kind: "paragraph",
          text: lineText,
          runs: [{ text: lineText }],
        });
      }
    }
  }

  const blob = await buildDocxBlobFromBlocks(blocks);
  return {
    blob,
    pageCount: extracted.pages.length,
    previewText: previewLines.slice(0, 60).join("\n"),
  };
}

export async function convertPdfToXlsx(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ blob: Blob; sheets: ParsedSheetData[]; pageCount: number }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const extracted = await extractPdfStructuredPages(bytes, onProgress);

  if (extracted.totalCharacters === 0) {
    throw new Error(
      "No selectable table or text was found in this PDF (it looks like a scanned image PDF). Run OCR first before exporting tables to Excel."
    );
  }

  const sheets: ParsedSheetData[] = extracted.pages
    .map((p) => ({
      name: `Page ${p.pageNumber}`,
      rows: extractSheetRowsFromPdfPage(p),
    }))
    .filter((s) => s.rows.length > 0);

  if (sheets.length > 1) {
    const combinedRows: string[][] = [];
    for (const sheet of sheets) {
      combinedRows.push([`--- ${sheet.name} ---`]);
      combinedRows.push(...sheet.rows);
      combinedRows.push([]);
    }
    sheets.unshift({ name: "All Pages", rows: combinedRows });
  }

  const blob = await buildXlsxBlobFromSheets(sheets);
  return {
    blob,
    sheets,
    pageCount: extracted.pages.length,
  };
}
