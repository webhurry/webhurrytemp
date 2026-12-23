import React from "react";
import Link from "next/link";
import { ShieldCheck, Info, Workflow } from "lucide-react";
import type { ToolDefinition } from "@/lib/tool-types";
import { CATEGORIES, getRelatedTools } from "@/lib/tool-registry";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Accordion } from "@/components/ui/Accordion";
import { ToolCard } from "@/components/tools/ToolCard";
import { AdSlot } from "@/components/tools/AdSlot";
import { ToolWorkspaceRouter } from "@/components/workspaces/ToolWorkspaceRouter";

export function ToolPageShell({ tool }: { tool: ToolDefinition }) {
  // Dedicated minimalist editorial shell exclusively for LinkedIn Rewind 2026
  if (tool.interactionMode === "linkedin-rewind") {
    return (
      <div
        className="py-8 sm:py-14"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(8, 123, 250, 0.08) 1px, transparent 0)",
          backgroundSize: "24px 24px",
        }}
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <ToolWorkspaceRouter tool={tool} />
        </div>
      </div>
    );
  }

  const categoryMeta = CATEGORIES[tool.category];
  const related = getRelatedTools(tool, 4);

  return (
    <div className="py-3.5 sm:py-10">
      <div className="mx-auto max-w-5xl px-3 sm:px-6 lg:px-8">
        {/* 1. Breadcrumb */}
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: categoryMeta.name, href: categoryMeta.href },
            { label: tool.name },
          ]}
        />

        {/* 2. Bold centered H1 + One-sentence explanation */}
        <header className="mb-4 sm:mb-6 flex flex-col items-center text-center space-y-2.5 sm:space-y-3">
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            <Badge tone={tool.isClientSide ? "client" : "server"}>
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {tool.isClientSide
                  ? "100% Free · No data saved · Your device only"
                  : "Server-assisted · Deleted immediately"}
              </span>
            </Badge>
            <Link
              href="/workflow"
              className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--color-border-soft)] bg-white px-2.5 py-0.5 text-xs font-bold text-[var(--color-royal-blue)] hover:bg-[var(--color-bg-light)]"
            >
              <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Chain in Workflow Builder</span>
            </Link>
          </div>
          <h1 className="wh-h1">{tool.name}</h1>
          <p className="text-sm sm:text-lg font-normal text-[var(--color-text-muted)] max-w-2xl">
            {tool.shortDescription}
          </p>
        </header>

        {/* 3. Tool-specific interaction zone */}
        <Card padding="sm" className="mb-6 sm:mb-8 sm:p-8 p-3.5">
          <ToolWorkspaceRouter tool={tool} />
        </Card>

        {/* 4 & 5. Privacy & honest technical limitation note */}
        <section aria-labelledby="privacy-note-heading" className="mb-8 space-y-3">
          <Card className="border-[var(--color-border-soft)] bg-white">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-success)]"
                aria-hidden="true"
              />
              <div>
                <h2 id="privacy-note-heading" className="text-base font-bold text-[var(--color-navy)]">
                  Privacy &amp; Processing Note
                </h2>
                <p className="mt-1 text-sm text-[var(--color-text-muted)]">{tool.privacyNote}</p>
              </div>
            </div>

            {tool.limitationNote && (
              <div className="mt-4 flex items-start gap-3 rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-3.5">
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-electric-blue)]"
                  aria-hidden="true"
                />
                <p className="text-xs sm:text-sm text-[var(--color-navy)]">{tool.limitationNote}</p>
              </div>
            )}
          </Card>
        </section>

        {/* 6 & 7. How-to steps + Supported formats/limits */}
        <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <section aria-labelledby="howto-heading">
            <Card className="h-full">
              <h2 id="howto-heading" className="wh-h3 mb-4">
                How to use {tool.name}
              </h2>
              <ol className="space-y-3">
                {tool.howToSteps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-[var(--color-navy)]">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-bg-light)] text-xs font-bold text-[var(--color-royal-blue)]">
                      {idx + 1}
                    </span>
                    <span className="pt-0.5 leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </Card>
          </section>

          <section aria-labelledby="formats-heading">
            <Card className="h-full">
              <h2 id="formats-heading" className="wh-h3 mb-4">
                Supported formats &amp; limits
              </h2>
              <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
                {tool.supportedFormatsSummary}
              </p>
              <dl className="mt-4 space-y-2 border-t border-[var(--color-border-soft)] pt-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="shrink-0 text-[var(--color-text-muted)]">Accepted extensions</dt>
                  <dd className="text-right font-mono font-semibold text-[var(--color-navy)] [overflow-wrap:anywhere]">
                    {tool.acceptedExtensions.join(", ")}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--color-text-muted)]">Recommended max size</dt>
                  <dd className="font-semibold text-[var(--color-navy)]">{tool.maxRecommendedMb} MB</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--color-text-muted)]">Account required</dt>
                  <dd className="font-semibold text-[var(--color-success-dark)]">Never</dd>
                </div>
              </dl>
            </Card>
          </section>
        </div>

        {/* AdSense reserved slot placed well away from upload, action, and download controls */}
        <AdSlot slotId={`tool-${tool.slug}-below`} position="bottom" />

        {/* 8. Tool-specific FAQs */}
        {tool.faqs.length > 0 && (
          <section aria-labelledby="tool-faq-heading" className="mb-10">
            <h2 id="tool-faq-heading" className="wh-h2 mb-4">
              Frequently Asked Questions
            </h2>
            <Accordion items={tool.faqs} headingLevel="h3" defaultOpenFirst={false} />
          </section>
        )}

        {/* 9. Related tools */}
        <section aria-labelledby="related-tools-heading">
          <h2 id="related-tools-heading" className="wh-h2 mb-4">
            Related document tools
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {related.map((rel) => (
              <ToolCard key={rel.slug} tool={rel} compact />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
