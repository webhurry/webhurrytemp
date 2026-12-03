import React from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "./Button";
import { cn } from "@/lib/utils";

export function ErrorState({
  title = "Could not process file",
  message,
  onRetry,
  retryLabel = "Try another file",
  className,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col gap-3 rounded-[12px] border border-[#FECACA] bg-[var(--color-error-bg)] p-5 text-[var(--color-navy)]",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-error)]" aria-hidden="true" />
        <div>
          <h3 className="text-base font-semibold text-[var(--color-error)]">{title}</h3>
          <p className="mt-1 text-sm text-[var(--color-navy)]">{message}</p>
        </div>
      </div>
      {onRetry && (
        <div>
          <Button variant="secondary" size="sm" onClick={onRetry}>
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
