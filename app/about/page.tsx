import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, UserCheck, Zap } from "lucide-react";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { TOOL_REGISTRY } from "@/lib/tool-registry";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = buildPageMetadata({
  title: "About Webhurry — Private PDF, AI & Exam Document Tools",
  description:
    "About Webhurry by Kishan Nishad: free zero-login PDF, Office, AI background remover, A4 passport sheet, OCR & EMI tools on-device.",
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
            Webhurry builds {TOOL_REGISTRY.length} fast, zero-login PDF, neural AI image editing, A4 passport printing, financial calculation, OCR, exam preparation, and Drive search tools that run directly inside your browser.
          </p>
        </header>

        <div className="space-y-6">
          <Card padding="lg" className="space-y-4">
            <h2 className="wh-h3">Why Webhurry Exists</h2>
            <p className="text-sm sm:text-base leading-relaxed text-[var(--color-navy)]">
              Students, job applicants, and working professionals run into the same frustrating hurdles every week: strict KB upload limits, formatting passport photo sheets for printing, changing messy photo backgrounds cleanly without erasing hair or faces, merging PDFs in the exact right order, or locating one document inside a giant public Google Drive link — while most websites demand sign-ups, slap on watermarks, downgrade file quality, or upload sensitive IDs to unknown servers.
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
              so all {TOOL_REGISTRY.length} utilities stay 100% free, instant, watermark-free, lossless where clarity matters, and engineered for on-device privacy.
            </p>
          </Card>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card className="space-y-2">
              <ShieldCheck className="h-6 w-6 text-[var(--color-electric-blue)]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[var(--color-navy)]">On-Device AI &amp; Workers</h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--color-text-muted)]">
                PDF workers, neural background segmentation, MediaPipe face detection, OCR, and EMI math all execute inside your browser without uploading personal files.
              </p>
            </Card>

            <Card className="space-y-2">
              <Lock className="h-6 w-6 text-[var(--color-success)]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[var(--color-navy)]">Zero Data Retained</h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--color-text-muted)]">
                No accounts, no profiles, and no server storage. Files stay strictly in local browser memory and clear when you reset or close the tab.
              </p>
            </Card>

            <Card className="space-y-2">
              <Zap className="h-6 w-6 text-[#D97706]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[var(--color-navy)]">Lossless &amp; Transparent</h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--color-text-muted)]">
                Merge PDF and Image-to-PDF preserve original quality with zero auto-compression, and every tool documents honest technical boundaries clearly.
              </p>
            </Card>
          </div>

          <Card padding="lg" className="space-y-4">
            <h2 className="wh-h3">What You Can Do on Webhurry</h2>
            <ul className="space-y-3 text-sm sm:text-base text-[var(--color-navy)]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                <span>
                  <strong>Visual PDF Merge, Organization &amp; Security:</strong> Reorder PDFs with live Page 1 visual preview cards (desktop drag-and-drop plus mobile touch-and-hold), inspect every page in a zoom lightbox, rotate per file, split, crop, resize, watermark, flatten, encrypt with passwords, or permanently redact sensitive boxes — with zero unwanted auto-compression when merging.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                <span>
                  <strong>3-Level PDF Compression &amp; Exact KB Leveler:</strong> Pick Extreme, Recommended, or Less compression, or dial in an exact KB ceiling for strict portal uploads.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                <span>
                  <strong>Neural AI Background Remover &amp; Backdrop Changer:</strong> Automatically detects faces to lock eyes and skin from accidental erasure, isolates portraits or objects cleanly with neural WASM segmentation, and swaps backgrounds to Transparent PNG, Pure White, Passport Blue, studio colors, or custom photos.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                <span>
                  <strong>Office Converters &amp; Universal File Opener:</strong> Convert Word (.docx/.doc), Excel (.xlsx/.csv), and PowerPoint (.pptx) files cleanly to or from PDF in-browser, or open any file directly (PDF, DOCX, XLSX, PPTX, Images, Audio, Video, ZIP archives, JSON, Code, or Hex dumps) without external apps.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                <span>
                  <strong>Passport Photo A4 Print Sheet Maker &amp; Exam Prep:</strong> Auto-detects faces for smart passport head-and-shoulder framing, pick exact photo counts (4, 8, 12, 30, 40, or Max Fit) packed from one side to save reusable A4 paper space with optional AI background change, custom margins between photos, borders, and scissor cut lines — alongside PAN/exam photo resizers and strict KB targets.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                <span>
                  <strong>Watermark Remover &amp; Crop/Rotate Image &amp; PDF:</strong> Erase corner stamps, PDF watermark annotations, or pale paper watermarks locally; crop, rotate, or flip images and PDFs cleanly — with drag-from-folder hover and instant <kbd className="rounded border px-1 text-xs">Ctrl+V</kbd> / <kbd className="rounded border px-1 text-xs">Cmd+V</kbd> paste support everywhere.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                <span>
                  <strong>LinkedIn Rewind 2026, EMI Loan Calculator, Hindi/English OCR, AI Content Detector &amp; Drive Search:</strong> Turn your LinkedIn Excel analytics into an animated GIF/HD card with zero backend storage, compute monthly EMI &amp; prepayment savings with downloadable PDF/CSV schedules, extract Hindi/English text via OCR, run local statistical AI writing analysis, search public Google Drive links, and chain multi-step PDF workflows.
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
