"use client";

import React, { useId } from "react";
import { cn } from "@/lib/utils";

export interface ProgressBarProps {
  value?: number;
  max?: number;
  label: string;
  showPercent?: boolean;
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  label,
  showPercent = true,
  className,
}: ProgressBarProps) {
  const id = useId();
  const isIndeterminate = value === undefined;
  const clamped = isIndeterminate ? undefined : Math.max(0, Math.min(max, value));
  const percent = clamped !== undefined && max > 0 ? Math.round((clamped / max) * 100) : null;

  return (
    <div className={cn("w-full space-y-1.5", className)}>
      <div className="flex items-center justify-between gap-2 text-sm">
        <label htmlFor={id} className="font-medium text-[var(--color-navy)]">
          {label}
        </label>
        {showPercent && percent !== null && (
          <span className="font-semibold tabular-nums text-[var(--color-royal-blue)]">
            {percent}%
          </span>
        )}
      </div>
      <progress
        id={id}
        className="wh-progress"
        value={clamped}
        max={max}
      />
    </div>
  );
}
