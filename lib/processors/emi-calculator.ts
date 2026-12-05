import { PDFDocument, PageSizes, StandardFonts, rgb } from "@cantoo/pdf-lib";

export interface EmiInput {
  principal: number;
  annualRatePct: number;
  tenureMonths: number;
  extraMonthlyPrepayment?: number;
}

export interface EmiMonthRow {
  month: number;
  year: number;
  openingBalance: number;
  emiPaid: number;
  principalPaid: number;
  interestPaid: number;
  prepaymentPaid: number;
  closingBalance: number;
}

export interface EmiYearRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  prepaymentPaid: number;
  totalPaid: number;
  endingBalance: number;
}

export interface EmiSummary {
  monthlyEmi: number;
  baseMonths: number;
  actualMonths: number;
  monthsSaved: number;
  totalInterest: number;
  interestWithoutPrepayment: number;
  interestSaved: number;
  totalPayment: number;
  principalSharePct: number;
  interestSharePct: number;
  monthlyRows: EmiMonthRow[];
  yearlyRows: EmiYearRow[];
}

export function calculateEmi(input: EmiInput): EmiSummary {
  const principal = Math.max(1000, Math.round(input.principal));
  const annualRate = Math.max(0, Math.min(60, input.annualRatePct));
  const tenureMonths = Math.max(1, Math.min(600, Math.round(input.tenureMonths)));
  const extraPrepay = Math.max(0, Math.round(input.extraMonthlyPrepayment ?? 0));

  const r = annualRate / 12 / 100;
  const monthlyEmi =
    r === 0
      ? principal / tenureMonths
      : (principal * r * Math.pow(1 + r, tenureMonths)) /
        (Math.pow(1 + r, tenureMonths) - 1);

  const baseTotalPayment = monthlyEmi * tenureMonths;
  const interestWithoutPrepayment = Math.max(0, baseTotalPayment - principal);

  const monthlyRows: EmiMonthRow[] = [];
  let balance = principal;
  let totalInterest = 0;
  let totalPayment = 0;

  for (let m = 1; m <= tenureMonths && balance > 0.01; m++) {
    const openingBalance = balance;
    const interest = openingBalance * r;
    const scheduledPrincipal = Math.min(openingBalance, Math.max(0, monthlyEmi - interest));
    const emiPaid = interest + scheduledPrincipal;
    const afterScheduled = Math.max(0, openingBalance - scheduledPrincipal);
    const prepay = Math.min(afterScheduled, extraPrepay);
    const closingBalance = Math.max(0, afterScheduled - prepay);

    totalInterest += interest;
    totalPayment += emiPaid + prepay;

    monthlyRows.push({
      month: m,
      year: Math.ceil(m / 12),
      openingBalance,
      emiPaid,
      principalPaid: scheduledPrincipal,
      interestPaid: interest,
      prepaymentPaid: prepay,
      closingBalance,
    });

    balance = closingBalance;
  }

  const yearMap = new Map<number, EmiYearRow>();
  for (const row of monthlyRows) {
    const cur = yearMap.get(row.year) ?? {
      year: row.year,
      principalPaid: 0,
      interestPaid: 0,
      prepaymentPaid: 0,
      totalPaid: 0,
      endingBalance: row.closingBalance,
    };
    cur.principalPaid += row.principalPaid;
    cur.interestPaid += row.interestPaid;
    cur.prepaymentPaid += row.prepaymentPaid;
    cur.totalPaid += row.emiPaid + row.prepaymentPaid;
    cur.endingBalance = row.closingBalance;
    yearMap.set(row.year, cur);
  }

  const yearlyRows = Array.from(yearMap.values());
  const actualMonths = monthlyRows.length;
  const monthsSaved = Math.max(0, tenureMonths - actualMonths);
  const interestSaved = Math.max(0, interestWithoutPrepayment - totalInterest);
  const safeTotal = Math.max(1, totalPayment);
  const principalSharePct = Math.round((principal / safeTotal) * 100);
  const interestSharePct = Math.max(0, 100 - principalSharePct);

  return {
    monthlyEmi,
    baseMonths: tenureMonths,
    actualMonths,
    monthsSaved,
    totalInterest,
    interestWithoutPrepayment,
    interestSaved,
    totalPayment,
    principalSharePct,
    interestSharePct,
    monthlyRows,
    yearlyRows,
  };
}

export function formatInr(amount: number): string {
  const rounded = Math.round(amount);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(rounded);
}

export function buildEmiCsv(summary: EmiSummary): string {
  const headers = [
    "Month",
    "Year",
    "Opening Balance (INR)",
    "EMI Paid (INR)",
    "Principal Paid (INR)",
    "Interest Paid (INR)",
    "Extra Prepayment (INR)",
    "Closing Balance (INR)",
  ];
  const rows = summary.monthlyRows.map((r) =>
    [
      r.month,
      r.year,
      Math.round(r.openingBalance),
      Math.round(r.emiPaid),
      Math.round(r.principalPaid),
      Math.round(r.interestPaid),
      Math.round(r.prepaymentPaid),
      Math.round(r.closingBalance),
    ].join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

function pdfSafeInr(amount: number): string {
  return `Rs. ${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount))}`;
}

export async function buildEmiPdfReport(
  summary: EmiSummary,
  input: EmiInput
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const [w, h] = PageSizes.A4;
  let page = doc.addPage([w, h]);
  let y = h - 54;

  page.drawText("Webhurry Loan & EMI Amortization Summary", {
    x: 48,
    y,
    size: 16,
    font: bold,
    color: rgb(0.08, 0.11, 0.2),
  });
  y -= 24;

  const summaryLines = [
    `Loan Principal: ${pdfSafeInr(input.principal)}   |   Interest Rate: ${input.annualRatePct}% p.a.   |   Tenure: ${summary.baseMonths} months`,
    `Monthly EMI: ${pdfSafeInr(summary.monthlyEmi)}   |   Total Interest: ${pdfSafeInr(summary.totalInterest)}   |   Total Payable: ${pdfSafeInr(summary.totalPayment)}`,
  ];
  if (summary.monthsSaved > 0) {
    summaryLines.push(
      `With Monthly Prepayment (${pdfSafeInr(input.extraMonthlyPrepayment ?? 0)}): Finish ${summary.monthsSaved} month(s) early, saving ${pdfSafeInr(summary.interestSaved)}`
    );
  }

  for (const line of summaryLines) {
    page.drawText(line, { x: 48, y, size: 10, font, color: rgb(0.25, 0.28, 0.36) });
    y -= 16;
  }

  y -= 12;
  const drawTableHeader = () => {
    page.drawText("Year", { x: 48, y, size: 10, font: bold });
    page.drawText("Principal Paid", { x: 110, y, size: 10, font: bold });
    page.drawText("Interest Paid", { x: 225, y, size: 10, font: bold });
    page.drawText("Total Paid", { x: 340, y, size: 10, font: bold });
    page.drawText("Ending Balance", { x: 445, y, size: 10, font: bold });
    y -= 8;
    page.drawLine({
      start: { x: 48, y },
      end: { x: w - 48, y },
      thickness: 0.75,
      color: rgb(0.8, 0.83, 0.88),
    });
    y -= 16;
  };

  drawTableHeader();

  for (const yr of summary.yearlyRows) {
    if (y < 60) {
      page = doc.addPage([w, h]);
      y = h - 54;
      drawTableHeader();
    }
    page.drawText(`Year ${yr.year}`, { x: 48, y, size: 9.5, font });
    page.drawText(pdfSafeInr(yr.principalPaid + yr.prepaymentPaid), { x: 110, y, size: 9.5, font });
    page.drawText(pdfSafeInr(yr.interestPaid), { x: 225, y, size: 9.5, font });
    page.drawText(pdfSafeInr(yr.totalPaid), { x: 340, y, size: 9.5, font });
    page.drawText(pdfSafeInr(yr.endingBalance), { x: 445, y, size: 9.5, font });
    y -= 16;
  }

  return doc.save({ useObjectStreams: false });
}
