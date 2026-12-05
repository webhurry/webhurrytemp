"use client";

import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

function WebhurryLogoMark({ className = "h-7 w-auto sm:h-8" }: { className?: string }) {
  return (
    <Image
      src="/logo/logo-mark.webp"
      alt=""
      width={426}
      height={280}
      priority
      className={cn("block shrink-0 object-contain", className)}
    />
  );
}

export function BrandLogo({
  variant = "horizontal",
  className,
}: {
  variant?: "horizontal" | "white" | "navy" | "icon";
  className?: string;
}) {
  if (variant === "icon") {
    return (
      <span className={cn("inline-flex items-center justify-center", className)} aria-label="Webhurry">
        <WebhurryLogoMark className="h-8 w-auto" />
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-2 sm:gap-2.5", className)}>
      <WebhurryLogoMark className="h-6 w-auto sm:h-7" />
      <span
        className={cn(
          "text-[1.2rem] sm:text-[1.45rem] font-extrabold tracking-tight leading-none",
          variant === "white" ? "text-white" : "text-[var(--color-navy)]"
        )}
      >
        Web
        <span
          className={
            variant === "white"
              ? "bg-gradient-to-r from-[#24B5F4] to-[#60A5FA] bg-clip-text text-transparent"
              : variant === "navy"
              ? "text-[var(--color-navy)]"
              : "bg-gradient-to-r from-[#087BFA] to-[#0284C7] bg-clip-text text-transparent"
          }
        >
          hurry
        </span>
      </span>
    </span>
  );
}
