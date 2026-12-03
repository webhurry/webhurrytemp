import { describe, expect, it } from "vitest";
import {
  detectFileTypeFromBytes,
  validateUploadedFile,
} from "@/lib/processors/validation";

describe("File signature & validation", () => {
  it("detects PDF magic bytes", () => {
    const bytes = new TextEncoder().encode("%PDF-1.7\n...");
    expect(detectFileTypeFromBytes(bytes, "doc.pdf")).toBe("pdf");
  });

  it("detects JPEG, PNG, WebP, and HEIC signatures", () => {
    expect(detectFileTypeFromBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpeg");
    expect(
      detectFileTypeFromBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    ).toBe("png");
    expect(
      detectFileTypeFromBytes(
        new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50])
      )
    ).toBe("webp");
    expect(
      detectFileTypeFromBytes(
        new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63])
      )
    ).toBe("heic");
  });

  it("rejects zero-byte files", async () => {
    const empty = new File([], "empty.pdf", { type: "application/pdf" });
    const res = await validateUploadedFile(empty, [".pdf"], 50);
    expect(res.valid).toBe(false);
    expect(res.error).toContain("0 bytes");
  });

  it("rejects spoofed extension when magic bytes do not match", async () => {
    const fakePdf = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], "fake.pdf", {
      type: "application/pdf",
    });
    const res = await validateUploadedFile(fakePdf, [".pdf"], 50);
    expect(res.valid).toBe(false);
    expect(res.error).toContain("PNG");
  });

  it("warns above recommended size and blocks above 2x safe limit", async () => {
    const pdfHead = new TextEncoder().encode("%PDF-1.4\n");
    const big = new File([pdfHead], "big.pdf", { type: "application/pdf" });
    Object.defineProperty(big, "size", { value: 60 * 1024 * 1024 });
    const warnRes = await validateUploadedFile(big, [".pdf"], 50);
    expect(warnRes.valid).toBe(true);
    expect(warnRes.warning).toBeDefined();

    const tooBig = new File([pdfHead], "huge.pdf", { type: "application/pdf" });
    Object.defineProperty(tooBig, "size", { value: 110 * 1024 * 1024 });
    const errRes = await validateUploadedFile(tooBig, [".pdf"], 50);
    expect(errRes.valid).toBe(false);
    expect(errRes.error).toContain("memory limit");
  });
});
