import JSZip from "jszip";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import {
  buildDocxBlobFromBlocks,
  buildXlsxBlobFromSheets,
  convertExcelToPdf,
  convertPptToPdf,
  convertWordToPdf,
  parseDocxBytes,
  parsePptxBytes,
  parseWorkbookBytes,
} from "@/lib/processors/office-convert";
import { extractZipEntryAsFile, inspectAndParseUniversalFile } from "@/lib/processors/file-opener";

async function createMinimalPptxFile(filename = "deck.pptx"): Promise<File> {
  const zip = new JSZip();
  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
</Types>`
  );
  zip.file(
    "ppt/slides/slide1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="2" name="Title"/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>
        <p:txBody><a:p><a:r><a:t>Quarterly Review</a:t></a:r></a:p></p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="3" name="Content"/></p:nvSpPr>
        <p:txBody>
          <a:p><a:r><a:t>Revenue grew 28% YoY</a:t></a:r></a:p>
          <a:p><a:r><a:t>Zero cloud uploads needed</a:t></a:r></a:p>
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`
  );
  zip.file(
    "ppt/notesSlides/notesSlide1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:notes xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
  <p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>Keep slides concise.</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld>
</p:notes>`
  );
  const bytes = await zip.generateAsync({ type: "uint8array" });
  return new File([new Uint8Array(bytes)], filename, {
    type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  });
}

describe("Office converters & Universal File Opener", () => {
  it("builds valid DOCX and converts Word documents cleanly to PDF", async () => {
    const docxBlob = await buildDocxBlobFromBlocks([
      { kind: "heading", level: 1, text: "Annual Plan", runs: [{ text: "Annual Plan", bold: true }] },
      { kind: "paragraph", text: "Executed privately in browser.", runs: [{ text: "Executed privately in browser." }] },
      {
        kind: "table",
        rows: [
          ["Quarter", "Target"],
          ["Q1", "100%"],
        ],
      },
    ]);

    const docxBytes = new Uint8Array(await docxBlob.arrayBuffer());
    const parsed = await parseDocxBytes(docxBytes, "plan.docx");
    expect(parsed.blocks.some((b) => b.kind === "heading" && b.text === "Annual Plan")).toBe(true);
    expect(parsed.blocks.some((b) => b.kind === "table" && b.rows[1][0] === "Q1")).toBe(true);

    const docxFile = new File([docxBytes], "plan.docx", { type: docxBlob.type });
    const pdfRes = await convertWordToPdf(docxFile, { pageSize: "A4" });
    const pdfDoc = await PDFDocument.load(await pdfRes.blob.arrayBuffer());
    expect(pdfDoc.getPageCount()).toBeGreaterThanOrEqual(1);
  });

  it("builds valid XLSX workbooks and converts Excel/CSV sheets cleanly to PDF", async () => {
    const xlsxBlob = await buildXlsxBlobFromSheets([
      {
        name: "Budget",
        rows: [
          ["Item", "Amount"],
          ["Tuition", "45000"],
          ["Books", "3200"],
        ],
      },
    ]);
    const xlsxBytes = new Uint8Array(await xlsxBlob.arrayBuffer());
    const wb = await parseWorkbookBytes(xlsxBytes, "budget.xlsx");
    expect(wb.sheets).toHaveLength(1);
    expect(wb.sheets[0].name).toBe("Budget");
    expect(wb.sheets[0].rows[1]).toEqual(["Tuition", "45000"]);

    const xlsxFile = new File([xlsxBytes], "budget.xlsx", { type: xlsxBlob.type });
    const pdfRes = await convertExcelToPdf(xlsxFile, { pageSize: "A4", orientation: "auto" });
    const pdfDoc = await PDFDocument.load(await pdfRes.blob.arrayBuffer());
    expect(pdfDoc.getPageCount()).toBeGreaterThanOrEqual(1);
  });

  it("parses PPTX slides & speaker notes and converts presentations to PDF", async () => {
    const pptxFile = await createMinimalPptxFile();
    const parsed = await parsePptxBytes(new Uint8Array(await pptxFile.arrayBuffer()), pptxFile.name);
    expect(parsed.slides).toHaveLength(1);
    expect(parsed.slides[0].title).toBe("Quarterly Review");
    expect(parsed.slides[0].bullets).toContain("Revenue grew 28% YoY");
    expect(parsed.slides[0].notes).toContain("Keep slides concise.");

    const pdfOut = await convertPptToPdf(pptxFile, { includeNotes: true });
    expect(pdfOut.slideCount).toBe(1);
    const doc = await PDFDocument.load(await pdfOut.blob.arrayBuffer());
    expect(doc.getPageCount()).toBe(1);
  });

  it("opens PDF, JSON, ZIP (including nested extraction), and unknown binary files universally", async () => {
    // 1. PDF
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    pdfDoc.addPage([400, 400]).drawText("Universal Opener Test", { x: 24, y: 350, size: 14, font });
    const pdfBytes = await pdfDoc.save();
    const pdfPreview = await inspectAndParseUniversalFile(
      new File([new Uint8Array(pdfBytes)], "sample.pdf", { type: "application/pdf" })
    );
    expect(pdfPreview.kind).toBe("pdf");

    // 2. JSON
    const jsonPreview = await inspectAndParseUniversalFile(
      new File([JSON.stringify({ ok: true, count: 42 })], "config.json", { type: "application/json" })
    );
    expect(jsonPreview.kind).toBe("text");
    if (jsonPreview.kind === "text") {
      expect(jsonPreview.textFormat).toBe("json");
      expect(jsonPreview.prettyJson).toContain('"count": 42');
    }

    // 3. ZIP + inner extraction
    const bundle = new JSZip();
    bundle.file("hello.txt", "Inside Archive");
    const zipBytes = await bundle.generateAsync({ type: "uint8array" });
    const zipFile = new File([new Uint8Array(zipBytes)], "bundle.zip", { type: "application/zip" });
    const zipPreview = await inspectAndParseUniversalFile(zipFile);
    expect(zipPreview.kind).toBe("zip");
    if (zipPreview.kind === "zip") {
      expect(zipPreview.entries.some((e) => e.path === "hello.txt")).toBe(true);
    }
    const inner = await extractZipEntryAsFile(zipFile, "hello.txt");
    expect(await inner.text()).toBe("Inside Archive");

    // 4. Unknown binary -> hex inspector
    const binFile = new File([new Uint8Array([0x00, 0x01, 0xde, 0xad, 0xbe, 0xef])], "firmware.bin");
    const binPreview = await inspectAndParseUniversalFile(binFile);
    expect(binPreview.kind).toBe("binary");
    if (binPreview.kind === "binary") {
      expect(binPreview.hexPreview).toContain("de ad be ef");
    }
  });
});
