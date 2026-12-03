"use client";

import React from "react";
import { CATEGORIES, CATEGORY_ORDER } from "@/lib/tool-registry";
import type { ToolCategoryId } from "@/lib/tool-types";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function CategoryNav({
  activeCategory,
  onSelect,
}: {
  activeCategory?: ToolCategoryId | "all";
  onSelect?: (category: ToolCategoryId | "all") => void;
}) {
  const { locale } = useI18n();

  if (onSelect) {
    return (
      <nav aria-label="Tool categories" className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onSelect("all")}
          aria-pressed={activeCategory === "all"}
          className={cn(
            "min-h-10 rounded-[8px] border px-4 py-2 text-sm font-semibold cursor-pointer wh-transition",
            activeCategory === "all"
              ? "border-[var(--color-electric-blue)] bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
              : "border-[var(--color-border-soft)] bg-white text-[var(--color-navy)] hover:bg-[var(--color-bg-light)]"
          )}
        >
          All Categories
        </button>
        {CATEGORY_ORDER.map((catId) => {
          const cat = CATEGORIES[catId];
          const selected = activeCategory === catId;
          return (
            <button
              key={catId}
              type="button"
              onClick={() => onSelect(catId)}
              aria-pressed={selected}
              className={cn(
                "min-h-10 rounded-[8px] border px-4 py-2 text-sm font-semibold cursor-pointer wh-transition",
                selected
                  ? "border-[var(--color-electric-blue)] bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                  : "border-[var(--color-border-soft)] bg-white text-[var(--color-navy)] hover:bg-[var(--color-bg-light)]"
              )}
            >
              {locale === "hi" ? cat.nameHi : cat.name}
            </button>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Tool categories" className="flex flex-wrap items-center gap-2">
      {CATEGORY_ORDER.map((catId) => {
        const cat = CATEGORIES[catId];
        return (
          <a
            key={catId}
            href={`#category-${catId}`}
            className="min-h-10 inline-flex items-center rounded-[8px] border border-[var(--color-border-soft)] bg-white px-4 py-2 text-sm font-semibold text-[var(--color-navy)] hover:border-[var(--color-electric-blue)] hover:bg-[var(--color-bg-light)] wh-transition"
          >
            {locale === "hi" ? cat.nameHi : cat.name}
          </a>
        );
      })}
    </nav>
  );
}
