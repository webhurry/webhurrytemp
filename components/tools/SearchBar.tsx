"use client";

import React, { useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight } from "lucide-react";
import { getToolHref, searchTools } from "@/lib/tool-registry";
import { useI18n } from "@/lib/i18n";
import { ToolIcon } from "./ToolIcon";
import { cn } from "@/lib/utils";

export function SearchBar({ className }: { className?: string }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const inputId = useId();
  const listboxId = useId();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => searchTools(query).slice(0, 8), [query]);
  const showDropdown = isOpen && query.trim().length > 0;

  const navigateToTool = (href: string) => {
    setIsOpen(false);
    setActiveIndex(-1);
    router.push(href);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || results.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === "Enter") {
      const chosen = results[activeIndex >= 0 ? activeIndex : 0];
      if (chosen) {
        e.preventDefault();
        navigateToTool(getToolHref(chosen));
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <search className={cn("relative w-full max-w-2xl", className)}>
      <div
        ref={containerRef}
        className="relative"
        onBlur={(e) => {
          if (!containerRef.current?.contains(e.relatedTarget as Node)) {
            setIsOpen(false);
          }
        }}
      >
        <label htmlFor={inputId} className="visually-hidden">
          {t("hero.searchLabel")}
        </label>
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-4 h-5 w-5 text-[var(--color-text-muted)]"
            aria-hidden="true"
          />
          <input
            id={inputId}
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            aria-controls={listboxId}
            aria-activedescendant={
              activeIndex >= 0 && results[activeIndex]
                ? `${listboxId}-opt-${results[activeIndex].slug}`
                : undefined
            }
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => {
              if (query.trim()) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={t("hero.searchPlaceholder")}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="min-h-13 w-full rounded-[12px] border border-[var(--color-border-soft)] bg-white pl-12 pr-4 text-base text-[var(--color-navy)] placeholder:text-[var(--color-text-muted)] wh-shadow"
          />
        </div>

        {showDropdown && (
          <div
            id={listboxId}
            role="listbox"
            aria-label="Matching document tools"
            className="absolute left-0 right-0 top-full z-40 mt-2 max-h-80 overflow-y-auto rounded-[12px] border border-[var(--color-border-soft)] bg-white p-2 wh-shadow"
          >
            {results.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm text-[var(--color-text-muted)]">
                No matching tool found. Try &ldquo;merge&rdquo;, &ldquo;compress&rdquo;, &ldquo;passport&rdquo;, or &ldquo;hindi ocr&rdquo;.
              </p>
            ) : (
              results.map((tool, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={tool.slug}
                    id={`${listboxId}-opt-${tool.slug}`}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => navigateToTool(getToolHref(tool))}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-[8px] px-3 py-2.5 text-left cursor-pointer wh-transition",
                      isActive
                        ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                        : "text-[var(--color-navy)] hover:bg-[var(--color-bg-light)]"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]">
                        <ToolIcon name={tool.icon} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">
                          {locale === "hi" ? tool.nameHi : tool.name}
                        </div>
                        <div className="truncate text-xs text-[var(--color-text-muted)]">
                          {locale === "hi" ? tool.shortDescriptionHi : tool.shortDescription}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </search>
  );
}
