import React from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "client" | "server" | "neutral" | "success" | "warning" | "error";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  client: "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)] border-[var(--color-border-soft)]",
  server: "bg-[var(--color-warning-bg)] text-[var(--color-warning-dark)] border-[#FDE68A]",
  neutral: "bg-[var(--color-bg-light)] text-[var(--color-navy)] border-[var(--color-border-soft)]",
  success: "bg-[var(--color-success-bg)] text-[var(--color-success-dark)] border-[#BBF7D0]",
  warning: "bg-[var(--color-warning-bg)] text-[var(--color-warning-dark)] border-[#FDE68A]",
  error: "bg-[var(--color-error-bg)] text-[var(--color-error)] border-[#FECACA]",
};

export function Badge({ tone = "neutral", className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-0.5 text-xs font-semibold leading-5",
        TONE_CLASSES[tone],
        className
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
