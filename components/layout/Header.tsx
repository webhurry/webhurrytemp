"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Download,
  FolderOpen,
  Grid,
  Home,
  Menu,
  ShieldCheck,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { usePwa } from "@/lib/pwa";
import { cn } from "@/lib/utils";
import { TOOL_REGISTRY, getToolBySlug, getToolHref } from "@/lib/tool-registry";
import type { ToolDefinition } from "@/lib/tool-types";
import { IconButton } from "@/components/ui/IconButton";
import { ToolIcon } from "@/components/tools/ToolIcon";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";

interface SidebarCategory {
  id: string;
  headingEn: string;
  headingHi: string;
  slugs: string[];
}

const SIDEBAR_CATEGORIES: SidebarCategory[] = [
  {
    id: "organize-pdf",
    headingEn: "Organize PDF",
    headingHi: "PDF व्यवस्थित करें",
    slugs: [
      "merge-pdf",
      "split-pdf",
      "reorder-pdf-pages",
      "delete-pdf-pages",
      "extract-pdf-pages",
      "duplicate-pdf-pages",
    ],
  },
  {
    id: "optimize-edit",
    headingEn: "Optimize & Edit PDF",
    headingHi: "संपादन और आकार",
    slugs: [
      "compress-pdf",
      "rotate-pdf",
      "crop-pdf",
      "resize-pdf",
      "add-page-numbers",
      "add-watermark",
      "watermark-remover",
      "flatten-pdf",
      "repair-pdf",
    ],
  },
  {
    id: "security-ai",
    headingEn: "PDF Security & AI",
    headingHi: "PDF सुरक्षा और AI",
    slugs: [
      "protect-pdf",
      "unlock-pdf",
      "redact-pdf",
      "sign-pdf",
      "pdf-metadata-editor",
      "pdf-health-checker",
      "ai-content-detector",
    ],
  },
  {
    id: "convert-office",
    headingEn: "Convert PDF & Office (PPT / Word)",
    headingHi: "PDF और ऑफिस कन्वर्ज़न",
    slugs: [
      "file-opener",
      "ppt-to-pdf",
      "word-to-pdf",
      "pdf-to-word",
      "excel-to-pdf",
      "pdf-to-excel",
      "pdf-to-jpg",
      "pdf-to-png",
      "pdf-to-webp",
      "pdf-to-text",
      "pdf-to-html",
      "image-to-pdf",
      "text-to-pdf",
    ],
  },
  {
    id: "image-tools",
    headingEn: "Image Tools & BG Remover",
    headingHi: "इमेज टूल्स",
    slugs: [
      "remove-background",
      "compress-image",
      "resize-image",
      "crop-image",
      "rotate-image",
      "convert-image",
    ],
  },
  {
    id: "indian-docs",
    headingEn: "Indian Docs, OCR & Calculators",
    headingHi: "परीक्षा, OCR और दस्तावेज़",
    slugs: [
      "drive-search",
      "passport-photo-resizer",
      "passport-photo-sheet-maker",
      "signature-resizer",
      "reduce-image-size-kb",
      "reduce-pdf-size-kb",
      "photo-signature-merger",
      "certificates-to-pdf",
      "exam-form-pdf-maker",
      "hindi-ocr",
      "hindi-pdf-text-extractor",
      "emi-calculator",
      "linkedin-rewind",
    ],
  },
];

function resolveCategoryTools(slugs: string[]): ToolDefinition[] {
  return slugs
    .map((slug) => getToolBySlug(slug))
    .filter((tool): tool is ToolDefinition => Boolean(tool));
}

export function Header() {
  const pathname = usePathname();
  const { locale } = useI18n();
  const { isStandalone, openInstallPopup } = usePwa();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Single open accordion category ID — clicking another automatically closes the active one
  const [openCategoryId, setOpenCategoryId] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSidebarOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const toggleCategory = (categoryId: string) => {
    setOpenCategoryId((prev) => (prev === categoryId ? null : categoryId));
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--color-border-soft)] bg-white/95 backdrop-blur-sm">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 lg:px-8">
          {/* Left: Three-line Sidebar Trigger + Brand Logo */}
          <div className="flex items-center gap-2 sm:gap-3">
            <IconButton
              aria-label={sidebarOpen ? "Close navigation sidebar" : "Open navigation sidebar"}
              aria-expanded={sidebarOpen}
              aria-controls="app-sidebar"
              variant="secondary"
              size="sm"
              onClick={() => setSidebarOpen((prev) => !prev)}
            >
              {sidebarOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </IconButton>

            <Link
              href="/"
              aria-label="Webhurry Home"
              onClick={() => setSidebarOpen(false)}
              className="flex shrink-0 items-center rounded-[8px]"
            >
              <BrandLogo variant="horizontal" />
            </Link>
          </div>

          {/* Right: Quick Install App Action + Light/Dark Switch */}
          <div className="flex items-center gap-2 shrink-0">
            {!isStandalone && (
              <button
                type="button"
                aria-label="Download Webhurry App"
                onClick={openInstallPopup}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-3 py-1.5 text-xs font-bold text-[var(--color-royal-blue)] hover:border-[var(--color-electric-blue)] cursor-pointer wh-transition"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Download App</span>
              </button>
            )}

            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Slide-out Accordion Sidebar Navigation (No top-bar clutter, auto-closing sections) */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Dimmed backdrop */}
          <div
            aria-hidden="true"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          />

          <aside
            id="app-sidebar"
            aria-label="Webhurry tools and navigation sidebar"
            className="relative z-10 flex h-full w-[min(86vw,340px)] flex-col border-r border-[var(--color-border-soft)] bg-white shadow-2xl"
          >
            {/* Sidebar Top Header */}
            <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border-soft)] px-4 py-3.5">
              <Link
                href="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2"
              >
                <BrandLogo variant="horizontal" />
              </Link>
              <IconButton
                aria-label="Close navigation sidebar"
                variant="secondary"
                size="sm"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </IconButton>
            </div>

            {/* Zero Sign-Up Badge */}
            <div className="border-b border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-4 py-2 text-[11px] font-bold text-[var(--color-royal-blue)] flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
              <span>100% Free · Zero Sign-Up Required · On-Device</span>
            </div>

            {/* Scrollable Navigation Body */}
            <nav
              aria-label="Sidebar navigation"
              className="flex-1 overflow-y-auto px-3 py-3 space-y-4"
            >
              {/* Core Shortcuts */}
              <div className="space-y-1">
                <Link
                  href="/"
                  onClick={() => setSidebarOpen(false)}
                  aria-current={pathname === "/" ? "page" : undefined}
                  className={cn(
                    "min-h-10 flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm font-bold wh-transition",
                    pathname === "/"
                      ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                      : "text-[var(--color-navy)] hover:bg-[var(--color-bg-light)]"
                  )}
                >
                  <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Home</span>
                </Link>

                <Link
                  href="/file-opener"
                  onClick={() => setSidebarOpen(false)}
                  aria-current={pathname === "/file-opener" ? "page" : undefined}
                  className={cn(
                    "min-h-10 flex items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-sm font-bold wh-transition",
                    pathname === "/file-opener"
                      ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                      : "text-[var(--color-navy)] hover:bg-[var(--color-bg-light)]"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <FolderOpen className="h-4 w-4 shrink-0 text-[var(--color-royal-blue)]" aria-hidden="true" />
                    <span>Universal File Opener</span>
                  </span>
                  <span className="rounded-full bg-[var(--color-bg-light)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--color-royal-blue)]">
                    PPT/PDF
                  </span>
                </Link>

                <Link
                  href="/linkedin-rewind"
                  onClick={() => setSidebarOpen(false)}
                  aria-current={pathname === "/linkedin-rewind" ? "page" : undefined}
                  className={cn(
                    "min-h-10 flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm font-bold wh-transition",
                    pathname === "/linkedin-rewind"
                      ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                      : "text-[var(--color-navy)] hover:bg-[var(--color-bg-light)]"
                  )}
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-[var(--color-royal-blue)]" aria-hidden="true" />
                  <span>LinkedIn Rewind 2026</span>
                </Link>

                <Link
                  href="/workflow"
                  onClick={() => setSidebarOpen(false)}
                  aria-current={pathname === "/workflow" ? "page" : undefined}
                  className={cn(
                    "min-h-10 flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm font-bold wh-transition",
                    pathname === "/workflow"
                      ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                      : "text-[var(--color-navy)] hover:bg-[var(--color-bg-light)]"
                  )}
                >
                  <Workflow className="h-4 w-4 shrink-0 text-[var(--color-royal-blue)]" aria-hidden="true" />
                  <span>Workflow Builder</span>
                </Link>

                <Link
                  href="/tools"
                  onClick={() => setSidebarOpen(false)}
                  aria-current={pathname === "/tools" ? "page" : undefined}
                  className={cn(
                    "min-h-10 flex items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-sm font-bold wh-transition",
                    pathname === "/tools"
                      ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                      : "text-[var(--color-navy)] hover:bg-[var(--color-bg-light)]"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Grid className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>All {TOOL_REGISTRY.length} Tools</span>
                  </span>
                </Link>
              </div>

              {/* Single-Open Accordion Categories */}
              <div className="border-t border-[var(--color-border-soft)] pt-3 space-y-1.5">
                <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Tool Categories
                </div>
                {SIDEBAR_CATEGORIES.map((cat) => {
                  const isOpen = openCategoryId === cat.id;
                  const tools = resolveCategoryTools(cat.slugs);
                  const panelId = `sidebar-cat-${cat.id}`;

                  return (
                    <div
                      key={cat.id}
                      className="rounded-[10px] border border-[var(--color-border-soft)] bg-white overflow-hidden"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleCategory(cat.id)}
                        className={cn(
                          "min-h-11 w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs sm:text-sm font-bold wh-transition cursor-pointer",
                          isOpen
                            ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                            : "text-[var(--color-navy)] hover:bg-[var(--color-bg-light)]"
                        )}
                      >
                        <span className="truncate">
                          {locale === "hi" ? cat.headingHi : cat.headingEn}
                        </span>
                        <span className="flex items-center gap-1.5 shrink-0">
                          <span className="rounded-full bg-[var(--color-bg-light)] px-1.5 py-0.5 text-[10px] font-extrabold text-[var(--color-text-muted)]">
                            {tools.length}
                          </span>
                          <ChevronDown
                            className={cn(
                              "h-4 w-4 transition-transform duration-150",
                              isOpen && "rotate-180"
                            )}
                            aria-hidden="true"
                          />
                        </span>
                      </button>

                      {isOpen && (
                        <ul
                          id={panelId}
                          className="border-t border-[var(--color-border-soft)] bg-[var(--color-bg-light)]/40 px-2 py-1.5 space-y-0.5"
                        >
                          {tools.map((tool) => (
                            <li key={tool.slug}>
                              <Link
                                href={getToolHref(tool)}
                                onClick={() => setSidebarOpen(false)}
                                className={cn(
                                  "min-h-9 flex items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-xs font-semibold wh-transition",
                                  pathname === `/${tool.slug}`
                                    ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)] font-bold"
                                    : "text-[var(--color-navy)] hover:bg-[var(--color-bg-light)] hover:text-[var(--color-royal-blue)]"
                                )}
                              >
                                <ToolIcon
                                  slug={tool.slug}
                                  name={tool.name}
                                  className="h-4 w-4 shrink-0"
                                />
                                <span className="truncate">
                                  {locale === "hi" ? tool.nameHi : tool.name}
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </nav>

            {/* Sidebar Footer: Persistent Download / Default App CTA */}
            {!isStandalone && (
              <div className="border-t border-[var(--color-border-soft)] p-3">
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    openInstallPopup();
                  }}
                  className="wh-cta-gradient flex min-h-11 w-full items-center justify-center gap-2 rounded-[10px] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm cursor-pointer wh-transition"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download Webhurry App (Default Opener)</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
