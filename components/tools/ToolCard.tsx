"use client";

import React from "react";
import Link from "next/link";
import type { ToolDefinition } from "@/lib/tool-types";
import { getToolHref } from "@/lib/tool-registry";
import { useI18n } from "@/lib/i18n";
import { prewarmToolEngines } from "@/lib/processors/prewarm";
import { ToolIcon } from "./ToolIcon";
import { cn } from "@/lib/utils";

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
      <div className="mb-2.5 sm:mb-3 flex items-center">
        <ToolIcon
          name={tool.icon}
          slug={tool.slug}
          className="h-9 w-9 sm:h-11 sm:w-11 wh-transition group-hover:scale-105"
        />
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
