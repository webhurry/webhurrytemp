"use client";

import React from "react";
import Link from "next/link";
import type { ToolDefinition } from "@/lib/tool-types";
import { getToolHref } from "@/lib/tool-registry";
import { useI18n } from "@/lib/i18n";
import { prewarmToolEngines } from "@/lib/processors/prewarm";
import { ToolIcon } from "./ToolIcon";
import { cn } from "@/lib/utils";

function getIconTileClasses(tool: ToolDefinition): string {
  switch (tool.interactionMode) {
    case "merge-pdf":
    case "split-pdf":
    case "delete-pdf-pages":
      return "bg-gradient-to-br from-[#FF5A36] to-[#E11D48] text-white";
    case "compress-pdf":
    case "reduce-pdf-kb":
    case "compress-image":
    case "reduce-image-kb":
      return "bg-gradient-to-br from-[#22C55E] to-[#15803D] text-white";
    case "rotate-pdf":
    case "reorder-pdf":
    case "extract-pdf-pages":
    case "duplicate-pdf-pages":
    case "add-watermark":
    case "add-page-numbers":
      return "bg-gradient-to-br from-[#A855F7] to-[#7C3AED] text-white";
    case "protect-pdf":
    case "unlock-pdf":
    case "sign-pdf":
    case "redact-pdf":
    case "flatten-pdf":
      return "bg-gradient-to-br from-[#073BFA] to-[#1D4ED8] text-white";
    case "pdf-to-image":
    case "image-to-pdf":
    case "convert-image":
    case "resize-image":
    case "crop-image":
      return "bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white";
    case "passport-photo-resizer":
    case "signature-resizer":
    case "photo-signature-merger":
    case "certificates-to-pdf":
    case "exam-form-pdf-maker":
      return "bg-gradient-to-br from-[#FB923C] to-[#EA580C] text-white";
    case "hindi-ocr":
    case "hindi-pdf-text":
    case "pdf-to-text":
    case "pdf-to-html":
    case "text-to-pdf":
      return "bg-gradient-to-br from-[#06B6D4] to-[#0284C7] text-white";
    default:
      return "bg-gradient-to-br from-[#087BFA] to-[#073BFA] text-white";
  }
}

export function ToolCard({
  tool,
  compact = false,
}: {
  tool: ToolDefinition;
  compact?: boolean;
}) {
  const { locale } = useI18n();
  const title = locale === "hi" ? tool.nameHi : tool.name;
  const description = locale === "hi" ? tool.shortDescriptionHi : tool.shortDescription;

  return (
    <Link
      href={getToolHref(tool)}
      onPointerEnter={() => prewarmToolEngines(tool.category)}
      onFocus={() => prewarmToolEngines(tool.category)}
      className={cn(
        "group wh-transition flex h-full flex-col rounded-[12px] border border-[var(--color-border-soft)] bg-white hover:-translate-y-0.5 hover:border-[var(--color-electric-blue)] hover:shadow-md",
        compact ? "p-3 sm:p-4" : "p-3 sm:p-5"
      )}
    >
      <div
        className={cn(
          "mb-2.5 sm:mb-3 flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-[10px] shadow-xs wh-transition group-hover:scale-105",
          getIconTileClasses(tool)
        )}
      >
        <ToolIcon name={tool.icon} className="h-4 w-4 sm:h-5 sm:w-5" />
      </div>

      <h3 className="text-[0.875rem] sm:text-[0.975rem] font-bold leading-snug text-[var(--color-navy)] group-hover:text-[var(--color-royal-blue)]">
        {title}
      </h3>
      <p className="mt-1 text-[11px] sm:text-xs leading-snug text-[var(--color-text-muted)] line-clamp-2">
        {description}
      </p>
    </Link>
  );
}
