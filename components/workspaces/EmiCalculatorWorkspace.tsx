"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Download, FileSpreadsheet } from "lucide-react";
import type { ToolDefinition } from "@/lib/tool-types";
import {
  buildEmiCsv,
  buildEmiPdfReport,
  calculateEmi,
  formatInr,
} from "@/lib/processors/emi-calculator";
import { Button } from "@/components/ui/Button";
import { trackToolEvent } from "@/lib/analytics";
import { useToast } from "@/components/ui/Toast";

type TenureUnit = "years" | "months";

const LOAN_PRESETS = [
  { label: "Home Loan", amount: 4000000, rate: 8.5, months: 240 },
  { label: "Car Loan", amount: 800000, rate: 9.2, months: 60 },
  { label: "Personal Loan", amount: 300000, rate: 12.5, months: 36 },
  { label: "Education Loan", amount: 1000000, rate: 9.5, months: 84 },
];

export function EmiCalculatorWorkspace({ tool }: { tool: ToolDefinition }) {
  const { pushToast } = useToast();

  const [principal, setPrincipal] = useState(1000000);
  const [annualRate, setAnnualRate] = useState(8.5);
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>("years");
  const [tenureValue, setTenureValue] = useState(10);
  const [extraPrepay, setExtraPrepay] = useState(0);
  const [expandedYear, setExpandedYear] = useState<number | null>(1);
  const [busyPdf, setBusyPdf] = useState(false);

  const tenureMonths = tenureUnit === "years" ? tenureValue * 12 : tenureValue;

  const summary = useMemo(
    () =>
      calculateEmi({
        principal,
        annualRatePct: annualRate,
        tenureMonths,
        extraMonthlyPrepayment: extraPrepay,
      }),
    [principal, annualRate, tenureMonths, extraPrepay]
  );

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadCsv = () => {
    const csv = buildEmiCsv(summary);
    triggerDownload(new Blob([csv], { type: "text/csv;charset=utf-8" }), "webhurry-emi-schedule.csv");
    trackToolEvent("tool_completed", { tool_slug: tool.slug, category: tool.category });
    pushToast({ tone: "success", title: "CSV downloaded", description: "Amortization table exported." });
  };

  const handleDownloadPdf = async () => {
    setBusyPdf(true);
    try {
      const pdfBytes = await buildEmiPdfReport(summary, {
        principal,
        annualRatePct: annualRate,
        tenureMonths,
        extraMonthlyPrepayment: extraPrepay,
      });
      triggerDownload(
        new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }),
        "webhurry-emi-schedule.pdf"
      );
      trackToolEvent("tool_completed", { tool_slug: tool.slug, category: tool.category });
      pushToast({ tone: "success", title: "PDF downloaded", description: "EMI summary PDF ready." });
    } finally {
      setBusyPdf(false);
    }
  };

  // Donut stroke math
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const principalArc = (summary.principalSharePct / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
          Quick Presets:
        </span>
        {LOAN_PRESETS.map((p) => (
          <Button
            key={p.label}
            variant="secondary"
            size="sm"
            onClick={() => {
              setPrincipal(p.amount);
              setAnnualRate(p.rate);
              setTenureUnit("years");
              setTenureValue(Math.round(p.months / 12));
              setExtraPrepay(0);
            }}
          >
            {p.label}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls Column */}
        <div className="lg:col-span-7 space-y-5 rounded-[14px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4 sm:p-6">
          {/* Loan Amount */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="emi-principal" className="text-sm font-bold text-[var(--color-navy)]">
                Loan Amount (₹)
              </label>
              <input
                id="emi-principal"
                type="number"
                min={10000}
                max={100000000}
                step={10000}
                value={principal}
                onChange={(e) => setPrincipal(Math.max(10000, Number(e.target.value) || 10000))}
                className="min-h-10 w-40 rounded-[6px] border border-[var(--color-border-soft)] bg-white px-3 text-right text-sm font-bold text-[var(--color-navy)]"
              />
            </div>
            <input
              type="range"
              aria-label="Loan Amount slider"
              min={50000}
              max={20000000}
              step={50000}
              value={Math.min(20000000, principal)}
              onChange={(e) => setPrincipal(Number(e.target.value))}
              className="wh-range w-full"
            />
            <div className="flex justify-between text-[11px] text-[var(--color-text-muted)]">
              <span>₹50K</span>
              <span>{formatInr(principal)}</span>
              <span>₹2 Cr</span>
            </div>
          </div>

          {/* Interest Rate */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="emi-rate" className="text-sm font-bold text-[var(--color-navy)]">
                Interest Rate (% p.a.)
              </label>
              <input
                id="emi-rate"
                type="number"
                min={0}
                max={36}
                step={0.1}
                value={annualRate}
                onChange={(e) => setAnnualRate(Math.max(0, Math.min(36, Number(e.target.value) || 0)))}
                className="min-h-10 w-28 rounded-[6px] border border-[var(--color-border-soft)] bg-white px-3 text-right text-sm font-bold text-[var(--color-navy)]"
              />
            </div>
            <input
              type="range"
              aria-label="Interest Rate slider"
              min={1}
              max={24}
              step={0.1}
              value={Math.min(24, annualRate)}
              onChange={(e) => setAnnualRate(Number(e.target.value))}
              className="wh-range w-full"
            />
          </div>

          {/* Loan Tenure */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="emi-tenure" className="text-sm font-bold text-[var(--color-navy)]">
                Loan Tenure
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="emi-tenure"
                  type="number"
                  min={1}
                  max={tenureUnit === "years" ? 35 : 420}
                  value={tenureValue}
                  onChange={(e) => {
                    const max = tenureUnit === "years" ? 35 : 420;
                    setTenureValue(Math.max(1, Math.min(max, Number(e.target.value) || 1)));
                  }}
                  className="min-h-10 w-24 rounded-[6px] border border-[var(--color-border-soft)] bg-white px-3 text-right text-sm font-bold text-[var(--color-navy)]"
                />
                <div className="inline-flex rounded-[8px] border border-[var(--color-border-soft)] bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (tenureUnit !== "years") {
                        setTenureUnit("years");
                        setTenureValue(Math.max(1, Math.round(tenureValue / 12)));
                      }
                    }}
                    className={`min-h-9 rounded-[6px] px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      tenureUnit === "years"
                        ? "bg-[var(--color-navy)] text-white"
                        : "text-[var(--color-navy)]"
                    }`}
                  >
                    Yr
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (tenureUnit !== "months") {
                        setTenureUnit("months");
                        setTenureValue(Math.max(1, tenureValue * 12));
                      }
                    }}
                    className={`min-h-9 rounded-[6px] px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      tenureUnit === "months"
                        ? "bg-[var(--color-navy)] text-white"
                        : "text-[var(--color-navy)]"
                    }`}
                  >
                    Mo
                  </button>
                </div>
              </div>
            </div>
            <input
              type="range"
              aria-label="Loan Tenure slider"
              min={1}
              max={tenureUnit === "years" ? 30 : 360}
              step={1}
              value={tenureValue}
              onChange={(e) => setTenureValue(Number(e.target.value))}
              className="wh-range w-full"
            />
          </div>

          {/* Optional Extra Prepayment */}
          <div className="space-y-1.5 rounded-[10px] border border-[var(--color-border-soft)] bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="emi-prepay" className="text-xs font-bold text-[var(--color-navy)]">
                Optional Extra Monthly Prepayment (₹)
              </label>
              <input
                id="emi-prepay"
                type="number"
                min={0}
                max={1000000}
                step={1000}
                value={extraPrepay}
                onChange={(e) => setExtraPrepay(Math.max(0, Number(e.target.value) || 0))}
                className="min-h-9 w-32 rounded-[6px] border border-[var(--color-border-soft)] bg-white px-2.5 text-right text-sm font-semibold text-[var(--color-navy)]"
              />
            </div>
            <p className="text-[11px] text-[var(--color-text-muted)]">
              Add an extra monthly amount toward principal to see how many months and interest you save.
            </p>
          </div>
        </div>

        {/* Result Summary Column */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-[14px] border border-[var(--color-border-soft)] bg-white p-5">
          <div className="text-center border-b border-[var(--color-border-soft)] pb-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
              Monthly EMI
            </p>
            <p
              data-testid="emi-monthly-output"
              className="mt-1 text-3xl sm:text-4xl font-extrabold text-[var(--color-royal-blue)]"
            >
              {formatInr(summary.monthlyEmi)}
            </p>
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
              for {summary.actualMonths} month(s)
              {summary.monthsSaved > 0 ? ` (${summary.monthsSaved} months saved!)` : ""}
            </p>
          </div>

          {/* SVG Donut Breakdown */}
          <div className="flex items-center justify-center gap-6 py-2">
            <svg width="132" height="132" viewBox="0 0 132 132" role="img" aria-label={`Principal ${summary.principalSharePct} percent vs Interest ${summary.interestSharePct} percent`}>
              <circle
                cx="66"
                cy="66"
                r={radius}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="16"
              />
              <circle
                cx="66"
                cy="66"
                r={radius}
                fill="none"
                stroke="#073BFA"
                strokeWidth="16"
                strokeDasharray={`${principalArc} ${circumference}`}
                transform="rotate(-90 66 66)"
              />
              <text
                x="66"
                y="63"
                textAnchor="middle"
                fill="currentColor"
                className="text-[12px] font-bold fill-[var(--color-navy)]"
              >
                {summary.principalSharePct}%
              </text>
              <text
                x="66"
                y="78"
                textAnchor="middle"
                fill="currentColor"
                className="text-[10px] fill-[var(--color-text-muted)]"
              >
                Principal
              </text>
            </svg>

            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex items-center gap-1.5 text-[var(--color-text-muted)]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#073BFA]" aria-hidden="true" />
                  <span>Principal Amount</span>
                </div>
                <p className="text-sm font-bold text-[var(--color-navy)]">{formatInr(principal)}</p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[var(--color-text-muted)]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" aria-hidden="true" />
                  <span>Total Interest</span>
                </div>
                <p className="text-sm font-bold text-[var(--color-navy)]">{formatInr(summary.totalInterest)}</p>
              </div>
              <div className="border-t border-[var(--color-border-soft)] pt-1.5">
                <span className="text-[var(--color-text-muted)]">Total Payable</span>
                <p className="text-sm font-extrabold text-[var(--color-navy)]">{formatInr(summary.totalPayment)}</p>
              </div>
            </div>
          </div>

          {summary.interestSaved > 0 && (
            <div className="rounded-[8px] border border-[var(--color-success)]/40 bg-[var(--color-success-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--color-success-dark)]">
              Prepayment saves {formatInr(summary.interestSaved)} in interest and finishes{" "}
              {summary.monthsSaved} month(s) early.
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              variant="primary"
              size="sm"
              isLoading={busyPdf}
              onClick={() => void handleDownloadPdf()}
              className="flex-1"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export PDF</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={handleDownloadCsv} className="flex-1">
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              <span>Export CSV</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Year-by-Year Amortization Schedule */}
      <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-white overflow-hidden">
        <div className="border-b border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-4 py-3">
          <h2 className="text-sm font-bold text-[var(--color-navy)]">
            Amortization Schedule ({summary.yearlyRows.length} year{summary.yearlyRows.length === 1 ? "" : "s"})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-[var(--color-border-soft)] bg-[var(--color-bg-light)]/60 text-[var(--color-text-muted)]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Year</th>
                <th className="px-4 py-2.5 font-semibold">Principal</th>
                <th className="px-4 py-2.5 font-semibold">Interest</th>
                <th className="px-4 py-2.5 font-semibold">Total Paid</th>
                <th className="px-4 py-2.5 font-semibold text-right">Closing Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-soft)]">
              {summary.yearlyRows.map((yr) => {
                const isOpen = expandedYear === yr.year;
                const monthsInYear = summary.monthlyRows.filter((m) => m.year === yr.year);
                return (
                  <React.Fragment key={yr.year}>
                    <tr className="hover:bg-[var(--color-bg-light)]/50">
                      <td className="px-4 py-2.5 font-semibold text-[var(--color-navy)]">
                        <button
                          type="button"
                          onClick={() => setExpandedYear(isOpen ? null : yr.year)}
                          aria-expanded={isOpen}
                          className="inline-flex min-h-9 items-center gap-1.5 px-1 py-1.5 cursor-pointer"
                        >
                          {isOpen ? (
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>Year {yr.year}</span>
                        </button>
                      </td>
                      <td className="px-4 py-2.5 text-[var(--color-navy)]">
                        {formatInr(yr.principalPaid + yr.prepaymentPaid)}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--color-text-muted)]">
                        {formatInr(yr.interestPaid)}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[var(--color-navy)]">
                        {formatInr(yr.totalPaid)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[var(--color-navy)]">
                        {formatInr(yr.endingBalance)}
                      </td>
                    </tr>
                    {isOpen &&
                      monthsInYear.map((m) => (
                        <tr key={m.month} className="bg-[var(--color-bg-light)]/40 text-xs">
                          <td className="pl-10 pr-4 py-1.5 text-[var(--color-text-muted)]">
                            Month {m.month}
                          </td>
                          <td className="px-4 py-1.5 text-[var(--color-navy)]">
                            {formatInr(m.principalPaid + m.prepaymentPaid)}
                          </td>
                          <td className="px-4 py-1.5 text-[var(--color-text-muted)]">
                            {formatInr(m.interestPaid)}
                          </td>
                          <td className="px-4 py-1.5 text-[var(--color-navy)]">
                            {formatInr(m.emiPaid + m.prepaymentPaid)}
                          </td>
                          <td className="px-4 py-1.5 text-right text-[var(--color-text-muted)]">
                            {formatInr(m.closingBalance)}
                          </td>
                        </tr>
                      ))}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
