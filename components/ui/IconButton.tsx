"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  "aria-label": string;
  variant?: "ghost" | "secondary" | "destructive";
  size?: "sm" | "md";
}

const VARIANT_CLASSES: Record<NonNullable<IconButtonProps["variant"]>, string> = {
  ghost:
    "bg-transparent text-[var(--color-navy)] hover:bg-[var(--color-bg-light)] border border-transparent",
  secondary:
    "bg-white text-[var(--color-navy)] border border-[var(--color-border-soft)] hover:bg-[var(--color-bg-light)] hover:border-[var(--color-electric-blue)]",
  destructive:
    "bg-white text-[var(--color-error)] border border-[var(--color-border-soft)] hover:bg-[var(--color-error-bg)] hover:border-[var(--color-error)]",
};

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ variant = "ghost", size = "md", className, children, type = "button", ...rest }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "wh-transition inline-flex items-center justify-center rounded-[8px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
          size === "sm" ? "min-h-10 min-w-10 p-2" : "min-h-11 min-w-11 p-2.5",
          VARIANT_CLASSES[variant],
          className
        )}
        {...rest}
      >
        {children}
      </button>
    );
  }
);

IconButton.displayName = "IconButton";
