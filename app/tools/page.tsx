import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ToolsCatalogClient } from "@/components/tools/ToolsCatalogClient";

export const metadata: Metadata = buildPageMetadata({
  title: "All Document Tools — PDF, Image, OCR & Indian Exam Utilities | Webhurry",
  description:
    "Browse all 40 free, private PDF, conversion, image, and document tools on Webhurry.",
  path: "/tools",
});

export default function AllToolsPage() {
  return (
    <div className="bg-[var(--color-bg-light)] py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "All Tools" }]} />
        <header className="mb-8 space-y-2">
          <h1 className="wh-h1">All Document Tools</h1>
          <p className="text-base sm:text-lg text-[var(--color-navy)]/80 max-w-3xl">
            Every tool listed here works completely in your browser — no sign-in, no watermarks, and no server uploads.
          </p>
        </header>
        <ToolsCatalogClient />
      </div>
    </div>
  );
}
