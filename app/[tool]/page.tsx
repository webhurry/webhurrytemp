import React from "react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  TOOL_REGISTRY,
  getToolBySlug,
  getToolHref,
  resolveToolSlug,
} from "@/lib/tool-registry";
import { buildToolJsonLd, buildToolMetadata } from "@/lib/seo/metadata";
import { ToolPageShell } from "@/components/tools/ToolPageShell";

export function generateStaticParams() {
  return TOOL_REGISTRY.map((tool) => ({
    tool: tool.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tool: string }>;
}): Promise<Metadata> {
  const { tool: rawSlug } = await params;
  const tool = resolveToolSlug(rawSlug) ?? getToolBySlug(rawSlug);
  if (!tool) return {};
  return buildToolMetadata(tool);
}

export default async function DirectToolPage({
  params,
}: {
  params: Promise<{ tool: string }>;
}) {
  const { tool: rawSlug } = await params;
  const tool = resolveToolSlug(rawSlug);
  if (!tool) notFound();

  if (rawSlug !== tool.slug) {
    permanentRedirect(getToolHref(tool));
  }

  const { breadcrumbList, softwareApp, howTo, faqPage } = buildToolJsonLd(tool);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbList) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApp) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howTo) }}
      />
      {faqPage && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPage) }}
        />
      )}
      <ToolPageShell tool={tool} />
    </>
  );
}
