export type DetectedFileType =
  | "pdf"
  | "jpeg"
  | "png"
  | "webp"
  | "heic"
  | "gif"
  | "bmp"
  | "avif"
  | "text"
  | "office-zip"
  | "office-ole2"
  | "unknown";

export interface ValidationResult {
  valid: boolean;
  detectedType: DetectedFileType;
  error?: string;
  warning?: string;
}

export function detectFileTypeFromBytes(bytes: Uint8Array, filename = ""): DetectedFileType {
  if (bytes.length === 0) return "unknown";

  // Check %PDF- within first 1024 bytes
  const headerSlice = bytes.subarray(0, Math.min(bytes.length, 1024));
  for (let i = 0; i <= headerSlice.length - 5; i++) {
    if (
      headerSlice[i] === 0x25 &&
      headerSlice[i + 1] === 0x50 &&
      headerSlice[i + 2] === 0x44 &&
      headerSlice[i + 3] === 0x46 &&
      headerSlice[i + 4] === 0x2d
    ) {
      return "pdf";
    }
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }

  // JPEG: FF D8 FF (allow small leading padded offset in first 32 bytes)
  const jpegProbeLen = Math.min(bytes.length - 2, 32);
  for (let i = 0; i < jpegProbeLen; i++) {
    if (bytes[i] === 0xff && bytes[i + 1] === 0xd8 && bytes[i + 2] === 0xff) {
      return "jpeg";
    }
  }

  // GIF: GIF8
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return "gif";
  }

  // BMP: BM
  if (bytes.length >= 2 && bytes[0] === 0x42 && bytes[1] === 0x4d) {
    return "bmp";
  }

  // WebP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }

  // HEIC / HEIF / AVIF: ISO BMFF 'ftyp' at bytes 4..7
  if (
    bytes.length >= 12 &&
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
    if (["avif", "avis"].includes(brand)) {
      return "avif";
    }
    if (["heic", "heix", "hevc", "hevx", "mif1", "msf1"].includes(brand)) {
      return "heic";
    }
  }

  // ZIP / OOXML (.docx, .xlsx, .pptx, .zip): PK\x03\x04 or empty PK\x05\x06
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 0x03 || bytes[2] === 0x05)
  ) {
    return "office-zip";
  }

  // Legacy OLE2 Compound Document (.doc, .xls, .ppt)
  if (
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0
  ) {
    return "office-ole2";
  }

  // Plain text / markup / spreadsheet text check
  const lower = filename.toLowerCase();
  if (
    lower.endsWith(".txt") ||
    lower.endsWith(".md") ||
    lower.endsWith(".csv") ||
    lower.endsWith(".tsv") ||
    lower.endsWith(".rtf") ||
    lower.endsWith(".html") ||
    lower.endsWith(".htm")
  ) {
    const probe = bytes.subarray(0, Math.min(bytes.length, 512));
    const hasNull = probe.some((b) => b === 0x00);
    if (!hasNull) return "text";
  }

  return "unknown";
}

const IMAGE_TYPES: DetectedFileType[] = ["jpeg", "png", "webp", "heic", "gif", "bmp", "avif"];

export function mapExtensionsToExpectedTypes(acceptedExtensions: string[]): DetectedFileType[] {
  const types = new Set<DetectedFileType>();
  for (const ext of acceptedExtensions) {
    const normalized = ext.toLowerCase();
    if (normalized === ".pdf") types.add("pdf");
    if ([".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".gif", ".bmp", ".avif"].includes(normalized)) {
      // Mobile browsers/apps often save PNG, WebP, or HEIC images with a .jpg extension;
      // allow any verified raster image signature while still rejecting spoofed PDFs/binaries.
      for (const imgType of IMAGE_TYPES) {
        types.add(imgType);
      }
    }
    if ([".txt", ".md", ".csv", ".tsv", ".rtf", ".html", ".htm"].includes(normalized)) {
      types.add("text");
    }
    if ([".docx", ".xlsx", ".pptx", ".ods", ".zip"].includes(normalized)) {
      types.add("office-zip");
    }
    if ([".doc", ".xls", ".ppt"].includes(normalized)) {
      types.add("office-ole2");
      types.add("office-zip");
    }
  }
  return Array.from(types);
}

export async function validateUploadedFile(
  file: File,
  acceptedExtensions: string[],
  maxRecommendedMb: number
): Promise<ValidationResult> {
  if (file.size === 0) {
    return {
      valid: false,
      detectedType: "unknown",
      error: `"${file.name}" is empty (0 bytes) and cannot be processed.`,
    };
  }

  const headBuffer = await file.slice(0, 1024).arrayBuffer();
  const headBytes = new Uint8Array(headBuffer);
  const detectedType = detectFileTypeFromBytes(headBytes, file.name);
  const allowAny = acceptedExtensions.length === 0 || acceptedExtensions.includes("*");
  const expectedTypes = allowAny ? [] : mapExtensionsToExpectedTypes(acceptedExtensions);

  if (!allowAny && !expectedTypes.includes(detectedType)) {
    return {
      valid: false,
      detectedType,
      error: `"${file.name}" does not match the supported file signature (${acceptedExtensions.join(", ")}). Detected: ${detectedType === "unknown" ? "unrecognized binary/format" : detectedType.toUpperCase()}.`,
    };
  }

  const fileMb = file.size / (1024 * 1024);
  if (fileMb > maxRecommendedMb * 2) {
    return {
      valid: false,
      detectedType,
      error: `"${file.name}" is ${fileMb.toFixed(1)} MB, which exceeds the safe browser memory limit (${maxRecommendedMb * 2} MB) for this tool.`,
    };
  }

  const warning =
    fileMb > maxRecommendedMb
      ? `"${file.name}" is ${fileMb.toFixed(1)} MB (above the ${maxRecommendedMb} MB recommended threshold). Processing may take longer in browser memory.`
      : undefined;

  return {
    valid: true,
    detectedType,
    warning,
  };
}

export function estimatePdfMemoryMb(totalBytes: number, rendersPages = true): number {
  const baseMb = totalBytes / (1024 * 1024);
  return Math.round(baseMb * (rendersPages ? 5 : 2.5));
}
