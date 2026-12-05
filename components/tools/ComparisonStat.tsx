import React from "react";
import { ArrowRight } from "lucide-react";
import { formatBytes, getSavingsPercent } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";

export function ComparisonStat({
  beforeBytes,
  afterBytes,
  beforeLabel = "Original",
  afterLabel = "Output",
  pageCount,
}: {
  beforeBytes: number;
  afterBytes: number;
  beforeLabel?: string;
  afterLabel?: string;
  pageCount?: number;
}) {
  const savings = getSavingsPercent(beforeBytes, afterBytes);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
        <div>
          <div className="text-[11px] sm:text-xs font-medium text-[var(--color-navy)]/75">{beforeLabel}</div>
          <div className="text-sm sm:text-base font-bold tabular-nums text-[var(--color-navy)]">
            {formatBytes(beforeBytes)}
          </div>
        </div>
        <ArrowRight className="h-4 w-4 text-[var(--color-electric-blue)]" aria-hidden="true" />
        <div>
          <div className="text-[11px] sm:text-xs font-medium text-[var(--color-navy)]/75">{afterLabel}</div>
          <div className="text-sm sm:text-base font-bold tabular-nums text-[var(--color-royal-blue)]">
            {formatBytes(afterBytes)}
          </div>
        </div>
        {typeof pageCount === "number" && (
          <div className="border-l border-[var(--color-border-soft)] pl-2.5 sm:pl-4">
            <div className="text-[11px] sm:text-xs font-medium text-[var(--color-navy)]/75">Pages</div>
            <div className="text-sm sm:text-base font-bold tabular-nums text-[var(--color-navy)]">{pageCount}</div>
          </div>
        )}
      </div>

      {savings > 0 ? (
        <Badge tone="success">{savings}% smaller</Badge>
      ) : savings < 0 ? (
        <Badge tone="neutral">
          {Math.abs(savings) >= 100 && beforeBytes > 0
            ? `${(afterBytes / beforeBytes).toFixed(1)}× size (lossless / upscaled)`
            : `${Math.abs(savings)}% larger`}
        </Badge>
      ) : (
        <Badge tone="neutral">Same size</Badge>
      )}
    </div>
  );
}
