import JSZip from "jszip";
import {
  parseDocxBytes,
  parsePptxBytes,
  parseWorkbookBytes,
  type ParsedDocxModel,
  type ParsedPptxModel,
  type ParsedWorkbookModel,
} from "./office-convert";

export interface ZipEntrySummary {
  path: string;
  compressedSize: number;
  uncompressedSize: number;
  isDir: boolean;
}

export type UniversalTextFormat = "json" | "markdown" | "html" | "xml" | "code" | "plain";

export type UniversalPreviewData =
  | { kind: "pdf"; filename: string; byteSize: number; detectedLabel: string; sha256: string }
  | { kind: "image"; filename: string; byteSize: number; detectedLabel: string; mimeType: string; sha256: string }
  | { kind: "docx"; filename: string; byteSize: number; detectedLabel: string; model: ParsedDocxModel; sha256: string }
  | { kind: "spreadsheet"; filename: string; byteSize: number; detectedLabel: string; model: ParsedWorkbookModel; sha256: string }
  | { kind: "pptx"; filename: string; byteSize: number; detectedLabel: string; model: ParsedPptxModel; sha256: string }
  | { kind: "audio" | "video"; filename: string; byteSize: number; detectedLabel: string; mimeType: string; sha256: string }
  | { kind: "zip"; filename: string; byteSize: number; detectedLabel: string; entries: ZipEntrySummary[]; sha256: string }
  | {
      kind: "text";
      filename: string;
      byteSize: number;
      detectedLabel: string;
      textFormat: UniversalTextFormat;
      text: string;
      prettyJson?: string;
      lineCount: number;
      charCount: number;
      truncated: boolean;
      sha256: string;
    }
  | { kind: "binary"; filename: string; byteSize: number; detectedLabel: string; hexPreview: string; sha256: string };

const TEXT_EXTENSIONS = new Set([
  "txt",
  "md",
  "markdown",
  "json",
  "jsonl",
  "xml",
  "svg",
  "html",
  "htm",
  "css",
  "scss",
  "js",
  "jsx",
  "ts",
  "tsx",
  "mjs",
  "cjs",
  "py",
  "java",
  "c",
  "cpp",
  "h",
  "go",
  "rs",
  "rb",
  "php",
  "sh",
  "zsh",
  "yaml",
  "yml",
  "toml",
  "ini",
  "env",
  "log",
  "sql",
  "rtf",
]);

const CODE_EXTENSIONS = new Set([
  "js",
  "jsx",
  "ts",
  "tsx",
  "mjs",
  "cjs",
  "py",
  "java",
  "c",
  "cpp",
  "h",
  "go",
  "rs",
  "rb",
  "php",
  "sh",
  "zsh",
  "css",
  "scss",
  "yaml",
  "yml",
  "toml",
  "sql",
]);

export function formatHexDump(bytes: Uint8Array, maxBytes = 2048): string {
  const limit = Math.min(bytes.length, maxBytes);
  const lines: string[] = [];
  for (let offset = 0; offset < limit; offset += 16) {
    const slice = bytes.slice(offset, offset + 16);
    const addr = offset.toString(16).padStart(6, "0");
    const hexParts: string[] = [];
    let ascii = "";
    for (let i = 0; i < 16; i++) {
      if (i < slice.length) {
        const b = slice[i];
        hexParts.push(b.toString(16).padStart(2, "0"));
        ascii += b >= 32 && b <= 126 ? String.fromCharCode(b) : ".";
      } else {
        hexParts.push("  ");
        ascii += " ";
      }
    }
    lines.push(`${addr}  ${hexParts.slice(0, 8).join(" ")}  ${hexParts.slice(8).join(" ")}  |${ascii}|`);
  }
  if (bytes.length > maxBytes) {
    lines.push(`... (${bytes.length - maxBytes} more bytes omitted from hex preview)`);
  }
  return lines.join("\n");
}

function isMostlyPrintableText(bytes: Uint8Array): boolean {
  if (bytes.length === 0) return true;
  const sample = bytes.slice(0, Math.min(bytes.length, 4096));
  let suspicious = 0;
  for (let i = 0; i < sample.length; i++) {
    const b = sample[i];
    if (b === 0) return false;
    if (b < 32 && b !== 9 && b !== 10 && b !== 13) {
      suspicious++;
    }
  }
  return suspicious / sample.length < 0.04;
}

export async function computeSha256Hex(bytes: Uint8Array): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    try {
      const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    } catch {
      return "unavailable";
    }
  }
  return "unavailable";
}

function matchMagicImageMime(bytes: Uint8Array): { mime: string; label: string } | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { mime: "image/png", label: "PNG Image" };
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", label: "JPEG Image" };
  }
  if (bytes.length >= 6 && String.fromCharCode(...bytes.slice(0, 4)) === "GIF8") {
    return { mime: "image/gif", label: "GIF Image" };
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return { mime: "image/webp", label: "WebP Image" };
  }
  if (bytes.length >= 2 && bytes[0] === 0x42 && bytes[1] === 0x4d) {
    return { mime: "image/bmp", label: "BMP Image" };
  }
  return null;
}

function getExtension(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot >= 0 ? filename.slice(dot + 1).toLowerCase() : "";
}

export async function inspectAndParseUniversalFile(file: File): Promise<UniversalPreviewData> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = getExtension(file.name);
  const sha256 = await computeSha256Hex(bytes);

  // 1. PDF signature (%PDF-)
  const isPdfHeader =
    bytes.length >= 5 && String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-";
  if (isPdfHeader || ext === "pdf" || file.type === "application/pdf") {
    return {
      kind: "pdf",
      filename: file.name,
      byteSize: file.size,
      detectedLabel: "PDF Document (application/pdf)",
      sha256,
    };
  }

  // 2. Zip & Office OOXML detection (PK\x03\x04)
  const isZipHeader = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  if (isZipHeader || ["docx", "xlsx", "pptx", "zip"].includes(ext)) {
    try {
      const zip = await JSZip.loadAsync(bytes);
      const names = Object.keys(zip.files);

      if (names.includes("word/document.xml") || ext === "docx") {
        const model = await parseDocxBytes(bytes, file.name);
        return {
          kind: "docx",
          filename: file.name,
          byteSize: file.size,
          detectedLabel: "Microsoft Word Document (.docx)",
          model,
          sha256,
        };
      }
      if (names.includes("xl/workbook.xml") || ext === "xlsx") {
        const model = await parseWorkbookBytes(bytes, file.name);
        return {
          kind: "spreadsheet",
          filename: file.name,
          byteSize: file.size,
          detectedLabel: "Excel Workbook (.xlsx)",
          model,
          sha256,
        };
      }
      if (names.some((n) => /^ppt\/slides\/slide\d+\.xml$/i.test(n)) || ext === "pptx") {
        const model = await parsePptxBytes(bytes, file.name);
        return {
          kind: "pptx",
          filename: file.name,
          byteSize: file.size,
          detectedLabel: "PowerPoint Presentation (.pptx)",
          model,
          sha256,
        };
      }

      const entries: ZipEntrySummary[] = Object.values(zip.files).map((entry) => {
        const meta = entry as unknown as {
          _data?: { compressedSize?: number; uncompressedSize?: number };
        };
        return {
          path: entry.name,
          compressedSize: Number(meta._data?.compressedSize ?? 0),
          uncompressedSize: Number(meta._data?.uncompressedSize ?? 0),
          isDir: entry.dir,
        };
      });
      return {
        kind: "zip",
        filename: file.name,
        byteSize: file.size,
        detectedLabel: `ZIP Archive (${entries.filter((e) => !e.isDir).length} files)`,
        entries,
        sha256,
      };
    } catch {
      // Fall through to extension/legacy handlers
    }
  }

  // 3. Legacy binary Word / Excel / PowerPoint (.doc, .xls, .ppt)
  if (ext === "doc") {
    return {
      kind: "docx",
      filename: file.name,
      byteSize: file.size,
      detectedLabel: "Legacy Word Binary (.doc)",
      model: await parseDocxBytes(bytes, file.name),
      sha256,
    };
  }
  if (ext === "xls" || ext === "csv" || ext === "tsv") {
    return {
      kind: "spreadsheet",
      filename: file.name,
      byteSize: file.size,
      detectedLabel: ext === "csv" ? "CSV Spreadsheet (.csv)" : ext === "tsv" ? "TSV Data (.tsv)" : "Legacy Excel (.xls)",
      model: await parseWorkbookBytes(bytes, file.name),
      sha256,
    };
  }
  if (ext === "ppt") {
    return {
      kind: "pptx",
      filename: file.name,
      byteSize: file.size,
      detectedLabel: "Legacy PowerPoint (.ppt)",
      model: await parsePptxBytes(bytes, file.name),
      sha256,
    };
  }

  // 4. SVG XML image
  if (ext === "svg" || file.type === "image/svg+xml") {
    return {
      kind: "image",
      filename: file.name,
      byteSize: file.size,
      detectedLabel: "SVG Vector Image",
      mimeType: "image/svg+xml",
      sha256,
    };
  }

  // 5. Raster Images (by magic bytes OR extension/mime)
  const magicImg = matchMagicImageMime(bytes);
  if (
    magicImg ||
    file.type.startsWith("image/") ||
    ["jpg", "jpeg", "png", "webp", "gif", "bmp", "ico", "avif"].includes(ext)
  ) {
    return {
      kind: "image",
      filename: file.name,
      byteSize: file.size,
      detectedLabel: magicImg?.label ?? `Image (${ext.toUpperCase() || file.type})`,
      mimeType: magicImg?.mime ?? (file.type || "image/png"),
      sha256,
    };
  }

  // 6. Audio & Video
  if (
    file.type.startsWith("audio/") ||
    ["mp3", "wav", "ogg", "m4a", "aac", "flac"].includes(ext)
  ) {
    return {
      kind: "audio",
      filename: file.name,
      byteSize: file.size,
      detectedLabel: `Audio (${ext.toUpperCase() || file.type})`,
      mimeType: file.type || (ext === "mp3" ? "audio/mpeg" : ext === "wav" ? "audio/wav" : "audio/ogg"),
      sha256,
    };
  }

  if (
    file.type.startsWith("video/") ||
    ["mp4", "webm", "mov", "m4v", "ogv"].includes(ext)
  ) {
    return {
      kind: "video",
      filename: file.name,
      byteSize: file.size,
      detectedLabel: `Video (${ext.toUpperCase() || file.type})`,
      mimeType: file.type || (ext === "webm" ? "video/webm" : "video/mp4"),
      sha256,
    };
  }

  // 7. Readable text / Markdown / JSON / Code / XML / HTML
  if (TEXT_EXTENSIONS.has(ext) || file.type.startsWith("text/") || isMostlyPrintableText(bytes)) {
    const raw = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    const maxChars = 250_000;
    const truncated = raw.length > maxChars;
    const text = truncated ? raw.slice(0, maxChars) : raw;
    let textFormat: UniversalTextFormat = "plain";
    let prettyJson: string | undefined;

    if (ext === "json" || ext === "jsonl" || file.type === "application/json") {
      textFormat = "json";
      try {
        prettyJson = JSON.stringify(JSON.parse(raw), null, 2);
      } catch {
        prettyJson = undefined;
      }
    } else if (ext === "md" || ext === "markdown") {
      textFormat = "markdown";
    } else if (ext === "html" || ext === "htm") {
      textFormat = "html";
    } else if (ext === "xml") {
      textFormat = "xml";
    } else if (CODE_EXTENSIONS.has(ext)) {
      textFormat = "code";
    }

    return {
      kind: "text",
      filename: file.name,
      byteSize: file.size,
      detectedLabel:
        textFormat === "plain"
          ? `Text File (${ext ? `.${ext}` : "UTF-8"})`
          : `${textFormat.toUpperCase()} File (.${ext || textFormat})`,
      textFormat,
      text,
      prettyJson,
      lineCount: raw.split(/\r?\n/).length,
      charCount: raw.length,
      truncated,
      sha256,
    };
  }

  // 8. Binary fallback inspector
  return {
    kind: "binary",
    filename: file.name,
    byteSize: file.size,
    detectedLabel: `Binary File (${ext ? `.${ext.toUpperCase()}` : file.type || "unknown"})`,
    hexPreview: formatHexDump(bytes),
    sha256,
  };
}

export async function extractZipEntryAsFile(zipFile: File, entryPath: string): Promise<File> {
  const bytes = new Uint8Array(await zipFile.arrayBuffer());
  const zip = await JSZip.loadAsync(bytes);
  const entry = zip.file(entryPath);
  if (!entry) {
    throw new Error(`Archive entry "${entryPath}" could not be found.`);
  }
  const innerBytes = new Uint8Array(await entry.async("uint8array"));
  const name = entryPath.split("/").pop() || "extracted-file";
  return new File([innerBytes], name, { type: "" });
}
