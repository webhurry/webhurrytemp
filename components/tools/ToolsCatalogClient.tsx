"use client";

import React, { useMemo, useState } from "react";
import type { ToolCategoryId } from "@/lib/tool-types";
import { TOOL_REGISTRY, searchTools } from "@/lib/tool-registry";
import { CategoryNav } from "@/components/tools/CategoryNav";
import { ToolCard } from "@/components/tools/ToolCard";

export function ToolsCatalogClient() {
  const [category, setCategory] = useState<ToolCategoryId | "all">("all");
  const [filterText, setFilterText] = useState("");

  const filtered = useMemo(() => {
    const base = filterText.trim() ? searchTools(filterText) : TOOL_REGISTRY;
    if (category === "all") return base;
    return base.filter((t) => t.category === category);
  }, [category, filterText]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <CategoryNav activeCategory={category} onSelect={setCategory} />
        <div className="w-full md:w-72">
          <label htmlFor="catalog-filter" className="visually-hidden">
            Filter tools
          </label>
          <input
            id="catalog-filter"
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter tools by name..."
            className="min-h-11 w-full rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3.5 text-sm text-[var(--color-navy)]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-[12px] border border-[var(--color-border-soft)] bg-white p-8 text-center text-sm text-[var(--color-text-muted)]">
          No tools matched &ldquo;{filterText}&rdquo;.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      )}
    </div>
  );
}
