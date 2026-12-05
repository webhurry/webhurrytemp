import { describe, expect, it } from "vitest";
import { PDFDocument } from "@cantoo/pdf-lib";
import { calculateSheetGridLayout } from "@/lib/processors/passport-sheet";
import { buildEmiPdfReport, calculateEmi, formatInr } from "@/lib/processors/emi-calculator";

describe("Passport Sheet layout & EMI calculator", () => {
  it("computes accurate A4 passport grid dimensions and copy counts", () => {
    const full = calculateSheetGridLayout({
      paper: "A4",
      photoWidthMm: 35,
      photoHeightMm: 45,
      gapMm: 4,
      pageMarginMm: 8,
      copies: "fill",
    });

    expect(full.cols).toBe(5);
    expect(full.rows).toBe(5);
    expect(full.maxCopies).toBe(25);
    expect(full.placedCopies).toBe(25);
    expect(full.positions).toHaveLength(25);

    const partial = calculateSheetGridLayout({
      paper: "A4",
      photoWidthMm: 35,
      photoHeightMm: 45,
      gapMm: 4,
      pageMarginMm: 8,
      copies: 8,
    });
    expect(partial.placedCopies).toBe(8);
    expect(partial.positions[5].row).toBe(1);
    expect(partial.positions[5].col).toBe(0);
    // Default top-left one-side packing leaves remaining A4 bottom paper reusable
    expect(partial.positions[0].xMm).toBe(8);
    expect(partial.savedAreaPct).toBeGreaterThan(55);

    // Selecting 30 or 40 photos with auto-rotate & fit-on-sheet cleanly packs 1 A4 page from one side
    const thirty = calculateSheetGridLayout({
      paper: "A4",
      photoWidthMm: 35,
      photoHeightMm: 45,
      gapMm: 3,
      pageMarginMm: 5,
      copies: 30,
      packAlignment: "top-left",
      autoRotateTile: true,
      fitCountOnSheet: true,
    });
    expect(thirty.placedCopies).toBe(30);
    expect(thirty.photoWidthMm).toBe(35);
    expect(thirty.photoHeightMm).toBe(45);

    const forty = calculateSheetGridLayout({
      paper: "A4",
      photoWidthMm: 35,
      photoHeightMm: 45,
      gapMm: 3,
      pageMarginMm: 5,
      copies: 40,
      packAlignment: "left-column",
      autoRotateTile: true,
      fitCountOnSheet: true,
    });
    expect(forty.placedCopies).toBe(40);
    expect(forty.positions[0].xMm).toBe(4);
  });

  it("calculates exact EMI, 0% interest edge case, prepayment savings, and exports valid PDF", async () => {
    const standard = calculateEmi({
      principal: 1000000,
      annualRatePct: 8.5,
      tenureMonths: 120,
    });
    expect(Math.round(standard.monthlyEmi)).toBe(12399);
    expect(standard.yearlyRows).toHaveLength(10);
    expect(formatInr(standard.monthlyEmi)).toContain("12,399");

    const zeroRate = calculateEmi({
      principal: 120000,
      annualRatePct: 0,
      tenureMonths: 12,
    });
    expect(Math.round(zeroRate.monthlyEmi)).toBe(10000);
    expect(Math.round(zeroRate.totalInterest)).toBe(0);

    const prepaid = calculateEmi({
      principal: 1000000,
      annualRatePct: 8.5,
      tenureMonths: 120,
      extraMonthlyPrepayment: 5000,
    });
    expect(prepaid.actualMonths).toBeLessThan(120);
    expect(prepaid.monthsSaved).toBeGreaterThan(20);
    expect(prepaid.interestSaved).toBeGreaterThan(100000);

    const pdfBytes = await buildEmiPdfReport(prepaid, {
      principal: 1000000,
      annualRatePct: 8.5,
      tenureMonths: 120,
      extraMonthlyPrepayment: 5000,
    });
    const parsed = await PDFDocument.load(pdfBytes);
    expect(parsed.getPageCount()).toBeGreaterThanOrEqual(1);
  });
});
