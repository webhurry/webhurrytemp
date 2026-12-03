import React from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg";
  interactive?: boolean;
}

const PADDING_MAP = {
  none: "",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

export function Card({
  padding = "md",
  interactive = false,
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[12px] border border-[var(--color-border-soft)] bg-white wh-shadow",
        interactive &&
          "wh-transition hover:border-[var(--color-electric-blue)] hover:-translate-y-0.5",
        PADDING_MAP[padding],
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
