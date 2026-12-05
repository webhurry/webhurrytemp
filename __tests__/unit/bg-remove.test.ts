import { describe, expect, it } from "vitest";
import { removeBackgroundFromRgba } from "@/lib/processors/bg-remove";
import { normalizeImageFileForPdf } from "@/lib/processors/image-core";
import {
  applyFaceProtectionToAlpha,
  computeAutoPassportCropRect,
} from "@/lib/processors/vision-ai";

describe("Background remover & lossless Image-to-PDF preservation", () => {
  it("removes uniform perimeter background while keeping solid center subject intact", () => {
    const w = 12;
    const h = 12;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = (y * w + x) * 4;
        const isCenter = x >= 4 && x <= 7 && y >= 4 && y <= 7;
        rgba[p] = isCenter ? 20 : 250;
        rgba[p + 1] = isCenter ? 40 : 250;
        rgba[p + 2] = isCenter ? 180 : 250;
        rgba[p + 3] = 255;
      }
    }

    const res = removeBackgroundFromRgba(rgba, w, h, {
      mode: "smart",
      sensitivity: 45,
      edgeFeather: 0,
      removeInnerHoles: false,
    });

    // Outer corner pixel (0, 0) must be transparent
    expect(res.data[3]).toBe(0);
    // Center foreground pixel (5, 5) must stay opaque
    const centerIdx = (5 * w + 5) * 4;
    expect(res.data[centerIdx + 3]).toBe(255);
    expect(res.removedPercent).toBeGreaterThan(70);
  });

  it("removes bright paper pixels cleanly in document mode while preserving dark ink", () => {
    const w = 4;
    const h = 1;
    const rgba = new Uint8ClampedArray([
      250, 250, 250, 255, // White paper
      20, 25, 45, 255, // Dark ink
      245, 245, 242, 255, // Off-white paper
      15, 20, 80, 255, // Blue pen ink
    ]);

    const res = removeBackgroundFromRgba(rgba, w, h, {
      mode: "document",
      sensitivity: 45,
      edgeFeather: 0,
      removeInnerHoles: true,
    });

    expect(res.data[3]).toBeLessThan(30); // paper cleared
    expect(res.data[4 + 3]).toBe(255); // dark ink opaque
    expect(res.data[8 + 3]).toBeLessThan(60); // off-white cleared
    expect(res.data[12 + 3]).toBe(255); // blue ink opaque
  });

  it("preserves large (>250 KB) PNG bytes losslessly without auto-converting to JPEG", async () => {
    // Valid PNG header padded past 250 KB to verify no lossy JPEG conversion occurs
    const bigPngBytes = new Uint8Array(300 * 1024);
    bigPngBytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const bigPng = new File([bigPngBytes], "highres-diagram.png", { type: "image/png" });

    const normalized = await normalizeImageFileForPdf(bigPng);
    expect(normalized.mime).toBe("image/png");
    expect(normalized.bytes.length).toBe(bigPngBytes.length);
  });

  it("frames off-center faces cleanly for passport proportions and locks face alpha", () => {
    // 1000x800 landscape photo where face sits at left-of-center x=200..320, y=140..260
    const rect = computeAutoPassportCropRect(1000, 800, 35, 45, [
      { originX: 200, originY: 140, width: 120, height: 120, score: 0.95 },
    ]);
    expect(rect.usedFaceDetection).toBe(true);
    // Face center (x=260) should fall near the horizontal center of the cropped box
    const cropCenterX = rect.sx + rect.sw / 2;
    expect(Math.abs(cropCenterX - 260)).toBeLessThan(15);

    // Ensure face protection restores full 255 alpha inside detected face oval
    const alpha = new Uint8Array(100 * 100); // all 0 initially
    applyFaceProtectionToAlpha(alpha, 100, 100, [
      { originX: 30, originY: 20, width: 40, height: 50, score: 0.9 },
    ]);
    expect(alpha[45 * 100 + 50]).toBe(255); // face center locked at 255
    expect(alpha[0]).toBe(0); // outer corner stays 0
  });
});
