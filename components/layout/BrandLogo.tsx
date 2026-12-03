import React from "react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  variant = "horizontal",
  className,
}: {
  variant?: "horizontal" | "white" | "navy" | "icon";
  className?: string;
}) {
  const src =
    variant === "navy" ? "/logo/logo-monochrome-navy.png" : "/logo/logo-icon.webp";

  if (variant === "icon") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt="Webhurry"
        width={40}
        height={40}
        className={cn("h-10 w-10 shrink-0 rounded-[10px] object-contain", className)}
      />
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-2 sm:gap-2.5", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        width={40}
        height={40}
        aria-hidden="true"
        className="h-8 w-8 sm:h-10 sm:w-10 shrink-0 object-contain"
      />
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
              : "bg-gradient-to-r from-[#073BFA] via-[#087BFA] to-[#24B5F4] bg-clip-text text-transparent"
          }
        >
          hurry
        </span>
      </span>
    </span>
  );
}
