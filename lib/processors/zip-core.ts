import JSZip from "jszip";

export interface ZipEntryInput {
  filename: string;
  data: Uint8Array | Blob | string;
}

export async function createZipBlob(entries: ZipEntryInput[]): Promise<Blob> {
  if (entries.length === 0) {
    throw new Error("Cannot create an empty ZIP archive.");
  }

  const zip = new JSZip();
  for (const entry of entries) {
    zip.file(entry.filename, entry.data);
  }

  return zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}
