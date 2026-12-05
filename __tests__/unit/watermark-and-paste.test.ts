import { describe, expect, it } from "vitest";
import { PDFDocument, PDFName } from "@cantoo/pdf-lib";
import {
  cleanLightWatermarkOnPaperRgba,
  inpaintMaskFromRgba,
  removePdfWatermarks,
} from "@/lib/processors/watermark-remove";

describe("Watermark Remover & Inpainting", () => {
  it("inpaints a masked corner stamp seamlessly from surrounding solid background pixels", () => {
    const w = 10;
    const h = 10;
    const rgba = new Uint8ClampedArray(w * h * 4);
    const mask = new Uint8Array(w * h);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const p = i * 4;
        const isStamp = x >= 6 && x <= 8 && y >= 6 && y <= 8;
        if (isStamp) {
          rgba[p] = 240;
          rgba[p + 1] = 20;
          rgba[p + 2] = 20;
          rgba[p + 3] = 255;
          mask[i] = 1;
        } else {
          // Clean blue sky background everywhere else
          rgba[p] = 40;
          rgba[p + 1] = 120;
          rgba[p + 2] = 220;
          rgba[p + 3] = 255;
        }
      }
    }

    const healed = inpaintMaskFromRgba(rgba, w, h, mask);
    const centerStampIdx = (7 * w + 7) * 4;
    expect(healed[centerStampIdx]).toBeLessThan(60); // red removed cleanly
    expect(healed[centerStampIdx + 2]).toBeGreaterThan(200); // blue restored cleanly
  });

  it("cleans pale gray watermarks on white paper while keeping dark ink sharp", () => {
    const rgba = new Uint8ClampedArray([
      205, 205, 205, 255, // Pale watermark on paper
      20, 22, 28, 255, // Dark printed text ink
    ]);
    const cleaned = cleanLightWatermarkOnPaperRgba(rgba, 2, 1, 55);
    expect(cleaned[0]).toBe(255);
    expect(cleaned[1]).toBe(255);
    expect(cleaned[2]).toBe(255);
    expect(cleaned[4]).toBeLessThan(25);
  });

  it("strips /Watermark annotations from PDF pages in vector mode", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([400, 600]);
    const annotRef = doc.context.register(
      doc.context.obj({
        Type: PDFName.of("Annot"),
        Subtype: PDFName.of("Watermark"),
        Rect: [50, 50, 200, 120],
      })
    );
    page.node.set(PDFName.of("Annots"), doc.context.obj([annotRef]));
    const bytes = await doc.save();

    const out = await removePdfWatermarks(bytes, {
      stripAnnotations: true,
      cleanPalePaper: false,
      paperStrength: 55,
      boxes: [],
    });
    expect(out.removedAnnotations).toBe(1);
    const reloaded = await PDFDocument.load(out.bytes);
    expect(reloaded.getPage(0).node.Annots()).toBeUndefined();
  });
});
