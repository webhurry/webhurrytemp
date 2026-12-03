"use client";

import React from "react";
import { CheckCircle2, Download, RotateCcw, Zap } from "lucide-react";
import { downloadBlob } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ComparisonStat } from "@/components/tools/ComparisonStat";

export interface ProcessedOutput {
  blob: Blob;
  filename: string;
  beforeBytes: number;
  pageCount?: number;
  note?: string;
  durationMs?: number;
}

export function SharedResultBar({
  result,
  onReset,
  extraActions,
}: {
  result: ProcessedOutput;
  onReset: () => void;
  extraActions?: React.ReactNode;
}) {
  const formattedDuration =
    typeof result.durationMs === "number"
      ? result.durationMs < 1000
        ? `${Math.max(1, Math.round(result.durationMs))} ms`
        : `${(result.durationMs / 1000).toFixed(2)} s`
      : null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-4 rounded-[12px] border border-[#BBF7D0] bg-[var(--color-success-bg)] p-4 sm:p-5"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-base font-bold leading-snug text-[var(--color-navy)]">
              Ready to download:{" "}
              <span className="font-semibold [overflow-wrap:anywhere]">{result.filename}</span>
            </h3>
            {result.note && (
              <p className="mt-1 text-xs sm:text-sm text-[var(--color-navy)]">{result.note}</p>
            )}
          </div>
        </div>
        {formattedDuration && (
          <div className="shrink-0 pl-7 sm:pl-0">
            <Badge tone="success">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Processed in {formattedDuration}</span>
            </Badge>
          </div>
        )}
      </div>

      <ComparisonStat
        beforeBytes={result.beforeBytes}
        afterBytes={result.blob.size}
        pageCount={result.pageCount}
      />

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button
          variant="primary"
          size="lg"
          onClick={() => downloadBlob(result.blob, result.filename)}
          className="w-full sm:w-auto"
        >
          <span className="inline-flex items-center gap-2">
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download {result.filename.endsWith(".zip") ? "ZIP" : "File"}</span>
          </span>
        </Button>

        {extraActions}

        <Button variant="secondary" size="md" onClick={onReset} className="w-full sm:w-auto">
          <span className="inline-flex items-center gap-2">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Process another file</span>
          </span>
        </Button>
      </div>
    </div>
  );
}
