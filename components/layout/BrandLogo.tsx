"use client";

import React, { useId } from "react";
import { cn } from "@/lib/utils";

function WebhurryLogoMark({ className = "h-8 w-9 sm:h-9 sm:w-10" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const leftId = `wh-wl-${uid}`;
  const midId = `wh-wm-${uid}`;
  const rightId = `wh-wr-${uid}`;
  const foldId = `wh-wf-${uid}`;

  return (
    <svg
      viewBox="0 0 120 104"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id={leftId} x1="8" y1="10" x2="54" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#073BFA" />
          <stop offset="100%" stopColor="#087BFA" />
        </linearGradient>
        <linearGradient id={midId} x1="36" y1="88" x2="72" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        <linearGradient id={rightId} x1="62" y1="16" x2="114" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF5A36" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={foldId} x1="78" y1="14" x2="112" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#073BFA" />
        </linearGradient>
      </defs>

      <path
        d="M12 18C9.2 10.6 15.2 4 22.8 5.2C27.5 6 31.3 9.2 33 13.7L55.5 74.5C58 81.2 53 88.4 45.8 88.4C41.2 88.4 37.1 85.6 35.4 81.3L12 18Z"
        fill={`url(#${leftId})`}
      />
      <path
        d="M35.5 81.5C32.7 74.8 35.8 67.1 42.4 64.1L52.8 35.8C55.6 28.2 65.9 27.6 69.6 34.8L86.4 67.6C90.2 75 84.8 83.8 76.5 83.8C71.9 83.8 67.7 81.2 65.6 77.1L59.8 65.8L53.2 81.8C50.4 88.6 39.2 89.2 35.5 81.5Z"
        fill={`url(#${midId})`}
      />
      <path
        d="M67.2 78.6C64.2 72.1 66.8 64.4 73.1 61.1L91.8 18.2C95.4 10 107.1 10.2 110.4 18.5C112 22.5 111.7 27 109.7 30.8L86.2 79.4C82.4 87.3 71 86.9 67.2 78.6Z"
        fill={`url(#${rightId})`}
      />
      <path
        d="M89.5 19.6L110.2 26.8L97.5 47.4C93.2 38.6 90.4 28.8 89.5 19.6Z"
        fill={`url(#${foldId})`}
        opacity="0.92"
      />
    </svg>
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
        <WebhurryLogoMark className="h-9 w-10" />
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-2 sm:gap-2.5", className)}>
      <WebhurryLogoMark className="h-7 w-8 sm:h-9 sm:w-10" />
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
              : "bg-gradient-to-r from-[#073BFA] via-[#087BFA] to-[#FF5A36] bg-clip-text text-transparent"
          }
        >
          hurry
        </span>
      </span>
    </span>
  );
}
