import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, UserCheck, Zap } from "lucide-react";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { TOOL_REGISTRY } from "@/lib/tool-registry";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = buildPageMetadata({
  title: "About Webhurry — Privacy-First On-Device Document Tools",
  description:
    "Learn about Webhurry, founded by Kishan Nishad to deliver free, fast, zero-login PDF, image, OCR, exam form, and public Drive search utilities directly in your browser.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className="py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About Webhurry" }]} />

        <header className="mb-8 space-y-3">
          <h1 className="wh-h1">About Webhurry</h1>
          <p className="text-base sm:text-lg leading-relaxed text-[var(--color-text-muted)] max-w-3xl">
            Webhurry builds fast, clean, zero-login PDF, image, OCR, exam preparation, and public Drive search utilities that run right on your own device.
          </p>
        </header>

        <div className="space-y-6">
          <Card padding="lg" className="space-y-4">
            <h2 className="wh-h3">Why Webhurry Exists</h2>
            <p className="text-sm sm:text-base leading-relaxed text-[var(--color-navy)]">
              Students, job applicants, and working professionals run into the same frustrating hurdle every week: online portals demand specific KB limits, cropped signatures, combined PDF certificates, or searching a single name inside a giant public Google Drive link — and most random websites force sign-ups, plaster watermarks, or upload private identity documents to unknown servers.
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-[var(--color-navy)]">
              Webhurry was created by{" "}
              <a
                href="https://www.linkedin.com/in/kishannishad"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--color-royal-blue)] underline"
              >
                Kishan Nishad
              </a>{" "}
              so all {TOOL_REGISTRY.length} essential utilities stay 100% free, instant, watermark-free, and engineered for on-device privacy.
            </p>
          </Card>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card className="space-y-2">
              <ShieldCheck className="h-6 w-6 text-[var(--color-electric-blue)]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[var(--color-navy)]">On-Device First</h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--color-text-muted)]">
                PDFs, photos, signatures, and OCR run directly inside your browser using local processing without uploading personal files to Webhurry servers.
              </p>
            </Card>

            <Card className="space-y-2">
              <Lock className="h-6 w-6 text-[var(--color-success)]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[var(--color-navy)]">Zero Data Retained</h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--color-text-muted)]">
                No accounts, no profiles, and no file storage. Temporary object links clear cleanly when you reset or close the tab.
              </p>
            </Card>

            <Card className="space-y-2">
              <Zap className="h-6 w-6 text-[#D97706]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[var(--color-navy)]">Honest Disclaimers</h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--color-text-muted)]">
                Every limitation is documented transparently — from visual-only signatures vs Aadhaar eSign to public-only sharing requirements in Drive Search.
              </p>
            </Card>
          </div>

          <Card padding="lg" className="space-y-4">
            <h2 className="wh-h3">What You Can Do on Webhurry</h2>
            <ul className="space-y-2.5 text-sm sm:text-base text-[var(--color-navy)]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                <span>
                  <strong>Organize, Optimize &amp; Secure PDFs:</strong> Merge, split, reorder, rotate, crop, add page numbers, watermark, flatten, protect with passwords, and permanently redact sensitive areas.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                <span>
                  <strong>Convert &amp; Edit Images:</strong> Convert between PDF, JPG, PNG, WebP, Text, and HTML; compress, crop, resize, or hit strict KB size limits cleanly.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                <span>
                  <strong>Indian Exam Docs &amp; Drive Search:</strong> Editable Passport/PAN photo &amp; signature formatters, Hindi + English OCR, Workflow pipelines, and fast name search across public Google Drive folders.
                </span>
              </li>
            </ul>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/tools"
                className="inline-flex items-center gap-1.5 rounded-[8px] wh-cta-gradient px-4 py-2.5 text-sm font-bold text-white"
              >
                <span>Explore All {TOOL_REGISTRY.length} Tools</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/guides"
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--color-border-soft)] bg-white px-4 py-2.5 text-sm font-bold text-[var(--color-navy)] hover:border-[var(--color-electric-blue)]"
              >
                <span>Read Document Guides</span>
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--color-border-soft)] bg-white px-4 py-2.5 text-sm font-bold text-[var(--color-navy)] hover:border-[var(--color-electric-blue)]"
              >
                <UserCheck className="h-4 w-4 text-[var(--color-royal-blue)]" aria-hidden="true" />
                <span>Contact Us</span>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
