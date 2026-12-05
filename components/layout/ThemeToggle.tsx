"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/**
 * Tactile dual-icon Light/Dark pill switch with accessible state announcements.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        "group relative inline-flex h-9 items-center gap-1.5 rounded-full border p-1 text-xs font-bold cursor-pointer wh-transition shrink-0 select-none",
        isDark
          ? "border-[#3E3E42] bg-[#2D2D30] text-[#F4F4F5] hover:border-[#5CA8FF]"
          : "border-[var(--color-border-soft)] bg-[var(--color-bg-light)] text-[var(--color-navy)] hover:border-[var(--color-electric-blue)]",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex h-6 w-6 items-center justify-center rounded-full wh-transition",
          !isDark
            ? "bg-white text-[#D97706] shadow-xs"
            : "text-[#A1A1AA]"
        )}
      >
        <Sun className="h-3.5 w-3.5" />
      </span>

      <span
        aria-hidden="true"
        className={cn(
          "flex h-6 w-6 items-center justify-center rounded-full wh-transition",
          isDark
            ? "bg-[#3E3E42] text-[#5CA8FF] shadow-xs"
            : "text-[#64748B]"
        )}
      >
        <Moon className="h-3.5 w-3.5" />
      </span>

      <span className="hidden sm:inline pr-1.5 tracking-tight">
        {isDark ? "Dark" : "Light"}
      </span>
    </button>
  );
}
