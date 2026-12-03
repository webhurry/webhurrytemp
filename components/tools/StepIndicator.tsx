import React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StepItem {
  id: string;
  label: string;
  status: "done" | "current" | "upcoming";
}

export function StepIndicator({ steps }: { steps: StepItem[] }) {
  return (
    <nav aria-label="Workflow progress" className="w-full py-2">
      <ol className="flex flex-wrap items-center gap-2 sm:gap-3">
        {steps.map((step, index) => {
          const isCurrent = step.status === "current";
          const isDone = step.status === "done";
          return (
            <li
              key={step.id}
              aria-current={isCurrent ? "step" : undefined}
              className="flex items-center gap-2 sm:gap-3"
            >
              <div
                className={cn(
                  "flex items-center gap-2 rounded-[8px] border px-3 py-2 text-sm font-semibold wh-transition",
                  isCurrent &&
                    "wh-cta-gradient border-transparent text-white shadow-sm",
                  isDone &&
                    "border-[#BBF7D0] bg-[var(--color-success-bg)] text-[var(--color-success-dark)]",
                  !isCurrent &&
                    !isDone &&
                    "border-[var(--color-border-soft)] bg-white text-[var(--color-text-muted)]"
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    isCurrent && "bg-white text-[var(--color-royal-blue)]",
                    isDone && "bg-[var(--color-success)] text-white",
                    !isCurrent && !isDone && "bg-[var(--color-bg-light)] text-[var(--color-navy)]/80"
                  )}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
                </span>
                <span>{step.label}</span>
              </div>
              {index < steps.length - 1 && (
                <span className="h-0.5 w-5 bg-[var(--color-border-soft)]" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
