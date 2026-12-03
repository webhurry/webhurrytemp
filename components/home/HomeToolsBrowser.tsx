"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Workflow } from "lucide-react";
import { TOOL_REGISTRY } from "@/lib/tool-registry";
import type { ToolDefinition } from "@/lib/tool-types";
import { ToolCard } from "@/components/tools/ToolCard";
import { cn } from "@/lib/utils";

type FilterGroupId =
  | "all"
  | "organize"
  | "optimize"
  | "convert"
  | "security"
  | "image"
  | "indian-docs";

const FILTER_PILLS: Array<{ id: FilterGroupId; label: string }> = [
  { id: "all", label: "All Tools" },
  { id: "organize", label: "Organize PDF" },
  { id: "optimize", label: "Compress & Size" },
  { id: "convert", label: "Convert" },
  { id: "security", label: "Security & Sign" },
  { id: "image", label: "Image Tools" },
  { id: "indian-docs", label: "Indian Docs & OCR" },
];

function matchesFilter(tool: ToolDefinition, group: FilterGroupId): boolean {
  if (group === "all") return true;
  if (group === "indian-docs") return tool.category === "indian-docs";
  if (group === "image") return tool.category === "image";
  if (group === "convert") return tool.category === "convert";
  if (group === "optimize") {
    return [
      "compress-pdf",
      "reduce-pdf-size-kb",
      "compress-image",
      "reduce-image-size-kb",
      "repair-pdf",
    ].includes(tool.slug);
  }
  if (group === "security") {
    return [
      "protect-pdf",
      "unlock-pdf",
      "redact-pdf",
      "sign-pdf",
      "flatten-pdf",
      "pdf-metadata-editor",
      "pdf-health-checker",
    ].includes(tool.slug);
  }
  if (group === "organize") {
    return (
      tool.category === "pdf" &&
      ![
        "compress-pdf",
        "repair-pdf",
        "protect-pdf",
        "unlock-pdf",
        "redact-pdf",
        "sign-pdf",
        "flatten-pdf",
        "pdf-metadata-editor",
        "pdf-health-checker",
      ].includes(tool.slug)
    );
  }
  return true;
}

export function HomeToolsBrowser() {
  const [activeGroup, setActiveGroup] = useState<FilterGroupId>("all");

  const visibleTools = useMemo(() => {
    const filtered = TOOL_REGISTRY.filter((t) => matchesFilter(t, activeGroup));
    if (activeGroup === "all") {
      // Put popular tools first for instant scanning
      return [...filtered].sort(
        (a, b) => (a.popularRank ?? 999) - (b.popularRank ?? 999)
      );
    }
    return filtered;
  }, [activeGroup]);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div
        role="group"
        aria-label="Filter tools by category"
        className="wh-no-scrollbar -mx-3 flex flex-nowrap items-center justify-start gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0"
      >
        {FILTER_PILLS.map((pill) => {
          const isSelected = activeGroup === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setActiveGroup(pill.id)}
              className={cn(
                "min-h-10 shrink-0 whitespace-nowrap rounded-full border px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-bold cursor-pointer wh-transition",
                isSelected
                  ? "border-[var(--color-navy)] bg-[var(--color-navy)] text-white shadow-xs"
                  : "border-[var(--color-border-soft)] bg-white text-[var(--color-navy)] hover:border-[var(--color-electric-blue)] hover:bg-[var(--color-bg-light)]"
              )}
            >
              {pill.label}
            </button>
          );
        })}

        <Link
          href="/workflow"
          className="min-h-10 shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full border border-[var(--color-electric-blue)] bg-[var(--color-bg-light)] px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-bold text-[var(--color-royal-blue)] hover:bg-[#DCEBFF] wh-transition"
        >
          <Workflow className="h-4 w-4" aria-hidden="true" />
          <span>Workflows</span>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
        {visibleTools.map((tool) => (
          <ToolCard key={tool.slug} tool={tool} />
        ))}
      </div>
    </div>
  );
}
