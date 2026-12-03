import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import {
  addPageNumbersToPdf,
  addWatermarkToPdf,
  cropPdfPages,
  deletePdfPages,
  duplicatePdfPages,
  extractPdfPages,
  flattenPdfForm,
  mergePdfs,
  parsePageRanges,
  protectPdf,
  readPdfMetadata,
  reorderPdfPages,
  repairPdfBestEffort,
  resizePdfPages,
  rotatePdf,
  splitPdf,
  unlockPdf,
  updatePdfMetadata,
  createPdfFromText,
} from "@/lib/processors/pdf-core";

async function makeSamplePdf(pageCount: number, labelPrefix = "Page"): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([400, 600]);
    page.drawText(`${labelPrefix} ${i + 1}`, { x: 40, y: 500, size: 18, font });
  }
  return doc.save();
}

describe("PDF core processors", () => {
  it("parses page ranges and rejects out-of-range inputs", () => {
    expect(parsePageRanges("1-3, 5", 6)).toEqual([0, 1, 2, 4]);
    expect(() => parsePageRanges("7", 5)).toThrow();
    expect(() => parsePageRanges("4-2", 5)).toThrow();
  });

  it("merges multiple PDFs and preserves total page count", async () => {
    const a = await makeSamplePdf(2, "A");
    const b = await makeSamplePdf(3, "B");
    const merged = await mergePdfs([a, b]);
    expect(merged.pageCount).toBe(5);
    const loaded = await PDFDocument.load(merged.bytes);
    expect(loaded.getPageCount()).toBe(5);
  });

  it("splits PDFs by ranges, interval, and every page", async () => {
    const src = await makeSamplePdf(5);
    const byRange = await splitPdf(src, { mode: "ranges", ranges: "1-2, 3-5" });
    expect(byRange).toHaveLength(2);
    expect(byRange[0].pageCount).toBe(2);
    expect(byRange[1].pageCount).toBe(3);

    const byEvery = await splitPdf(src, { mode: "every" });
    expect(byEvery).toHaveLength(5);
  });

  it("rotates, reorders, deletes, extracts, and duplicates pages", async () => {
    const src = await makeSamplePdf(4);

    const rotated = await rotatePdf(src, { 0: 90, 2: 180 });
    const rotDoc = await PDFDocument.load(rotated);
    expect(rotDoc.getPage(0).getRotation().angle).toBe(90);
    expect(rotDoc.getPage(2).getRotation().angle).toBe(180);

    const reordered = await reorderPdfPages(src, [3, 2, 1, 0]);
    expect((await PDFDocument.load(reordered)).getPageCount()).toBe(4);

    const deleted = await deletePdfPages(src, [1, 3]);
    expect((await PDFDocument.load(deleted)).getPageCount()).toBe(2);

    await expect(deletePdfPages(src, [0, 1, 2, 3])).rejects.toThrow();

    const extracted = await extractPdfPages(src, [0, 2], true);
    expect(extracted).toHaveLength(2);

    const duplicated = await duplicatePdfPages(src, [0], 2, "inline");
    expect((await PDFDocument.load(duplicated)).getPageCount()).toBe(6);
  });

  it("crops and resizes PDF pages", async () => {
    const src = await makeSamplePdf(2);
    const cropped = await cropPdfPages(src, { top: 10, right: 10, bottom: 10, left: 10 });
    const cropDoc = await PDFDocument.load(cropped);
    expect(cropDoc.getPage(0).getCropBox().width).toBeCloseTo(320, 0);

    const resized = await resizePdfPages(src, "A4", "portrait");
    const resDoc = await PDFDocument.load(resized);
    expect(Math.round(resDoc.getPage(0).getWidth())).toBe(595);
  });

  it("adds page numbers, text watermark, and flattens form fields", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([400, 600]);
    const form = doc.getForm();
    const field = form.createTextField("applicant_name");
    field.setText("Aarav");
    field.addToPage(page, { x: 50, y: 400, width: 200, height: 30 });
    const withForm = await doc.save();

    const flattened = await flattenPdfForm(withForm);
    expect(flattened.flattenedFieldCount).toBe(1);
    const flatDoc = await PDFDocument.load(flattened.bytes);
    expect(flatDoc.getForm().getFields()).toHaveLength(0);

    const numbered = await addPageNumbersToPdf(flattened.bytes, {
      position: "bottom-center",
      format: "page-n-of-total",
      startFromPage: 1,
      startNumber: 1,
      fontSize: 11,
      margin: 20,
    });
    expect((await PDFDocument.load(numbered)).getPageCount()).toBe(1);

    const watermarked = await addWatermarkToPdf(numbered, {
      type: "text",
      text: "CONFIDENTIAL",
      opacity: 0.25,
      rotationDeg: 45,
      fontSize: 36,
      tiled: true,
    });
    expect(watermarked.length).toBeGreaterThan(numbered.length);
  });

  it("encrypts with AES-256 and unlocks only with the valid password", async () => {
    const src = await makeSamplePdf(2);
    const encrypted = await protectPdf(src, {
      userPassword: "secret-123",
      allowPrinting: true,
      allowCopying: false,
    });

    await expect(PDFDocument.load(encrypted)).rejects.toThrow();
    await expect(unlockPdf(encrypted, "wrong-pass")).rejects.toThrow();

    const unlocked = await unlockPdf(encrypted, "secret-123");
    const unlockedDoc = await PDFDocument.load(unlocked);
    expect(unlockedDoc.getPageCount()).toBe(2);
  });

  it("updates metadata, creates text PDF, and handles corrupted/empty inputs", async () => {
    const src = await makeSamplePdf(1);
    const updated = await updatePdfMetadata(src, {
      title: "Passport Copy",
      author: "Webhurry User",
      subject: "Verification",
      keywords: "id, verification",
      creator: "Webhurry",
      producer: "Webhurry",
    });
    const meta = await readPdfMetadata(updated);
    expect(meta.title).toBe("Passport Copy");
    expect(meta.author).toBe("Webhurry User");

    const textPdf = await createPdfFromText("Hello Webhurry\nSecond line", {
      pageSize: "A4",
      fontName: "Helvetica",
      fontSize: 12,
      marginPt: 40,
    });
    expect((await PDFDocument.load(textPdf)).getPageCount()).toBe(1);

    const repaired = await repairPdfBestEffort(updated);
    expect(repaired.pageCount).toBe(1);

    await expect(mergePdfs([new Uint8Array(0), src])).rejects.toThrow(/empty/i);
    await expect(repairPdfBestEffort(new TextEncoder().encode("not a pdf"))).rejects.toThrow();
  });
});
