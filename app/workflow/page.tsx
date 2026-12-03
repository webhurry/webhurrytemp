import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { WorkflowBuilderClient } from "@/components/workflow/WorkflowBuilderClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Document Workflow Builder — Chain PDF & Image Tools | Webhurry",
  description:
    "Combine images or PDFs, resize to A4, add page numbers, watermark, compress, and lock with a password in one easy step-by-step workflow.",
  path: "/workflow",
  keywords: ["pdf workflow builder", "chain pdf tools", "images to compressed pdf"],
});

export default function WorkflowPage() {
  return (
    <div className="bg-[var(--color-bg-light)] py-8 sm:py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Workflow Builder" }]} />

        <header className="mb-8 space-y-2">
          <h1 className="wh-h1">Document Workflow Builder</h1>
          <p className="text-base sm:text-lg text-[var(--color-navy)]/80 max-w-3xl">
            Chain multiple document steps into one simple flow. Your files stay right on your device between steps — no re-downloading or re-uploading needed.
          </p>
        </header>

        <WorkflowBuilderClient />
      </div>
    </div>
  );
}
