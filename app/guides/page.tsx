import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { GUIDES } from "@/lib/guides-data";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = buildPageMetadata({
  title: "Document & PDF Guides — Compression, OCR & Exam Prep | Webhurry",
  description:
    "In-depth practical guides on compressing PDFs cleanly, preparing Indian exam photos & signatures, running Hindi OCR, and permanent PDF redaction.",
  path: "/guides",
});

export default function GuidesIndexPage() {
  return (
    <div className="bg-[var(--color-bg-light)] py-8 sm:py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Guides" }]} />
        <header className="mb-8 space-y-2">
          <h1 className="wh-h1">Document Guides &amp; Tutorials</h1>
          <p className="text-base sm:text-lg text-[var(--color-navy)]/80 max-w-3xl">
            Clear, engineering-accurate walkthroughs for PDF compression, redaction, Hindi OCR, and Indian portal document formatting.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {GUIDES.map((guide) => (
            <Link key={guide.slug} href={`/guides/${guide.slug}`} className="group block h-full">
              <Card interactive className="flex h-full flex-col justify-between">
                <div>
                  <div className="text-xs font-semibold text-[var(--color-royal-blue)]">
                    {guide.categoryLabel} · {guide.readTimeMinutes} min read
                  </div>
                  <h2 className="mt-2 text-xl font-bold text-[var(--color-navy)] group-hover:text-[var(--color-royal-blue)]">
                    {guide.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
                    {guide.description}
                  </p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-royal-blue)]">
                  <span>Read full guide</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
