"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "destructive";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  loadingLabel?: string;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "wh-cta-gradient text-white border border-transparent shadow-sm active:translate-y-px",
  secondary:
    "bg-white text-[var(--color-navy)] border border-[var(--color-border-soft)] hover:bg-[var(--color-bg-light)] hover:border-[var(--color-electric-blue)] active:translate-y-px",
  ghost:
    "bg-transparent text-[var(--color-navy)] border border-transparent hover:bg-[var(--color-bg-light)] active:bg-[var(--color-border-soft)]",
  destructive:
    "bg-[var(--color-error)] text-white border border-transparent hover:brightness-95 active:translate-y-px",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "min-h-10 px-3.5 py-2 text-sm gap-1.5",
  md: "min-h-11 px-5 py-2.5 text-[0.9375rem] gap-2",
  lg: "min-h-12 px-6 py-3 text-base gap-2.5",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      isLoading = false,
      loadingLabel,
      disabled,
      className,
      children,
      type = "button",
      ...rest
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || isLoading);
    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading || undefined}
        className={cn(
          "wh-transition inline-flex items-center justify-center rounded-[8px] font-semibold leading-none cursor-pointer select-none disabled:opacity-55 disabled:cursor-not-allowed disabled:transform-none",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className
        )}
        {...rest}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
        <span className="inline-flex items-center justify-center gap-1.5">
          {isLoading && loadingLabel ? loadingLabel : children}
        </span>
      </button>
    );
  }
);

Button.displayName = "Button";
