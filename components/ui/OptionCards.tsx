"use client";

import React, { useId } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface VisualOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
  icon?: React.ReactNode;
}

export function OptionCards<T extends string>({
  legend,
  value,
  onChange,
  options,
  columns = 3,
  mobileColumns = 1,
}: {
  legend: string;
  value: T;
  onChange: (nextValue: T) => void;
  options: VisualOption<T>[];
  columns?: 2 | 3;
  mobileColumns?: 1 | 2 | 3;
}) {
  const groupName = useId();
  const compactMobile = mobileColumns > 1;

  return (
    <fieldset className="space-y-2">
      <legend className="text-xs font-bold uppercase tracking-wider text-[var(--color-navy)]/80">
        {legend}
      </legend>
      <div
        className={cn(
          "grid gap-2 sm:gap-2.5",
          mobileColumns === 3
            ? "grid-cols-3"
            : mobileColumns === 2
            ? "grid-cols-2"
            : "grid-cols-1",
          columns === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"
        )}
      >
        {options.map((opt) => {
          const selected = value === opt.value;
          const inputId = `${groupName}-${opt.value}`;
          return (
            <label
              key={opt.value}
              htmlFor={inputId}
              className={cn(
                "wh-option-card wh-transition relative flex cursor-pointer rounded-[10px] border select-none",
                compactMobile
                  ? "flex-col items-center justify-center gap-1.5 p-2.5 text-center sm:flex-row sm:justify-start sm:gap-3 sm:p-3 sm:text-left"
                  : "flex-row items-center gap-3 p-3 text-left",
                selected
                  ? "border-[var(--color-royal-blue)] bg-[#EFF6FF] shadow-xs ring-1 ring-[var(--color-royal-blue)]/25"
                  : "border-[var(--color-border-soft)] bg-white hover:border-[var(--color-electric-blue)]/60 hover:bg-[var(--color-bg-light)]/50"
              )}
            >
              <input
                id={inputId}
                type="radio"
                name={groupName}
                value={opt.value}
                checked={selected}
                onChange={() => onChange(opt.value)}
                className="visually-hidden"
              />

              {opt.icon && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-[8px] border wh-transition",
                    selected
                      ? "border-[var(--color-royal-blue)]/30 bg-[var(--color-royal-blue)] text-white"
                      : "border-[var(--color-border-soft)] bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                  )}
                >
                  {opt.icon}
                </span>
              )}

              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block text-xs sm:text-sm font-bold leading-tight",
                    selected ? "text-[var(--color-royal-blue)]" : "text-[var(--color-navy)]"
                  )}
                >
                  {opt.label}
                </span>
                {opt.hint && (
                  <span
                    className={cn(
                      "mt-0.5 block text-[11px] sm:text-xs font-medium text-[var(--color-navy)]/70",
                      compactMobile && "hidden sm:block"
                    )}
                  >
                    {opt.hint}
                  </span>
                )}
              </span>

              {selected && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-4 w-4 sm:h-5 sm:w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-royal-blue)] text-white",
                    compactMobile && "absolute top-1.5 right-1.5 sm:static"
                  )}
                >
                  <Check className="h-2.5 w-2.5 sm:h-3 sm:w-3 stroke-[3]" />
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
