"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Globe, Workflow, ChevronDown, ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getToolBySlug, getToolHref } from "@/lib/tool-registry";
import type { ToolDefinition } from "@/lib/tool-types";
import { IconButton } from "@/components/ui/IconButton";
import { ToolIcon } from "@/components/tools/ToolIcon";
import { BrandLogo } from "./BrandLogo";

interface MegaColumn {
  headingEn: string;
  headingHi: string;
  slugs: string[];
}

const CONVERT_COLUMNS: MegaColumn[] = [
  {
    headingEn: "Convert From PDF",
    headingHi: "PDF से बदलें",
    slugs: ["pdf-to-jpg", "pdf-to-png", "pdf-to-webp", "pdf-to-text", "pdf-to-html"],
  },
  {
    headingEn: "Convert To PDF",
    headingHi: "PDF में बदलें",
    slugs: ["image-to-pdf", "text-to-pdf", "certificates-to-pdf", "exam-form-pdf-maker"],
  },
  {
    headingEn: "Image Formats",
    headingHi: "इमेज टूल्स",
    slugs: ["convert-image", "compress-image", "resize-image", "crop-image"],
  },
];

const ALL_TOOLS_COLUMNS: MegaColumn[] = [
  {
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
    headingEn: "Optimize & Edit",
    headingHi: "संपादन और आकार",
    slugs: [
      "compress-pdf",
      "rotate-pdf",
      "crop-pdf",
      "resize-pdf",
      "add-page-numbers",
      "add-watermark",
      "flatten-pdf",
      "repair-pdf",
    ],
  },
  {
    headingEn: "PDF Security",
    headingHi: "PDF सुरक्षा",
    slugs: [
      "protect-pdf",
      "unlock-pdf",
      "redact-pdf",
      "sign-pdf",
      "pdf-metadata-editor",
      "pdf-health-checker",
    ],
  },
  {
    headingEn: "Convert PDF",
    headingHi: "PDF कन्वर्ज़न",
    slugs: [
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
    headingEn: "Image Tools",
    headingHi: "इमेज टूल्स",
    slugs: ["compress-image", "resize-image", "crop-image", "convert-image"],
  },
  {
    headingEn: "Exam & India Docs",
    headingHi: "परीक्षा और दस्तावेज़",
    slugs: [
      "passport-photo-resizer",
      "signature-resizer",
      "reduce-image-size-kb",
      "reduce-pdf-size-kb",
      "photo-signature-merger",
      "certificates-to-pdf",
      "exam-form-pdf-maker",
      "hindi-ocr",
      "hindi-pdf-text-extractor",
    ],
  },
];

function resolveColumnTools(slugs: string[]): ToolDefinition[] {
  return slugs
    .map((slug) => getToolBySlug(slug))
    .filter((tool): tool is ToolDefinition => Boolean(tool));
}

export function Header() {
  const pathname = usePathname();
  const { locale, setLocale, t } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileExpandedMenu, setMobileExpandedMenu] = useState<"convert" | "all" | null>(null);
  const [activeDesktopMenu, setActiveDesktopMenu] = useState<"convert" | "all" | null>(null);

  const headerRef = useRef<HTMLElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedByHoverAtRef = useRef<number>(0);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openDesktopMenu = (menu: "convert" | "all") => {
    clearCloseTimer();
    setActiveDesktopMenu((prev) => {
      if (prev !== menu) {
        openedByHoverAtRef.current = Date.now();
      }
      return menu;
    });
  };

  const handleDesktopTriggerClick = (menu: "convert" | "all") => {
    clearCloseTimer();
    setActiveDesktopMenu((prev) => {
      if (prev === menu) {
        if (Date.now() - openedByHoverAtRef.current < 450) {
          return menu;
        }
        return null;
      }
      return menu;
    });
  };

  const scheduleCloseDesktopMenu = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setActiveDesktopMenu(null);
    }, 120);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveDesktopMenu(null);
        setMobileMenuOpen(false);
      }
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setActiveDesktopMenu(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      clearCloseTimer();
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, []);

  const primaryLinks = [
    { href: "/merge-pdf", label: locale === "hi" ? "PDF मर्ज" : "Merge PDF" },
    { href: "/split-pdf", label: locale === "hi" ? "PDF स्प्लिट" : "Split PDF" },
    { href: "/compress-pdf", label: locale === "hi" ? "PDF कंप्रेस" : "Compress PDF" },
  ];

  const activeColumns =
    activeDesktopMenu === "convert"
      ? CONVERT_COLUMNS
      : activeDesktopMenu === "all"
      ? ALL_TOOLS_COLUMNS
      : [];

  return (
    <header
      ref={headerRef}
      onMouseLeave={scheduleCloseDesktopMenu}
      className="sticky top-0 z-40 border-b border-[var(--color-border-soft)] bg-white/95 backdrop-blur-sm"
    >
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 py-2.5 sm:px-6 sm:py-3 lg:px-8">
        <Link
          href="/"
          aria-label="Webhurry Home"
          onClick={() => setActiveDesktopMenu(null)}
          className="flex shrink-0 items-center rounded-[8px]"
        >
          <BrandLogo variant="horizontal" />
        </Link>

        <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
          {primaryLinks.map((item) => {
            const isCurrent = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
                onMouseEnter={() => setActiveDesktopMenu(null)}
                onClick={() => setActiveDesktopMenu(null)}
                className={cn(
                  "wh-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-2 text-[13px] font-bold uppercase tracking-wide whitespace-nowrap",
                  isCurrent
                    ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)] underline decoration-2 underline-offset-4"
                    : "text-[var(--color-navy)] hover:bg-[var(--color-bg-light)] hover:text-[var(--color-royal-blue)]"
                )}
              >
                <span>{item.label}</span>
              </Link>
            );
          })}

          {/* Convert Tools Mega Dropdown Trigger */}
          <div onMouseEnter={() => openDesktopMenu("convert")}>
            <button
              type="button"
              aria-expanded={activeDesktopMenu === "convert"}
              aria-controls="desktop-mega-menu"
              onClick={() => handleDesktopTriggerClick("convert")}
              className={cn(
                "wh-transition inline-flex items-center gap-1 rounded-[8px] px-3 py-2 text-[13px] font-bold uppercase tracking-wide whitespace-nowrap cursor-pointer",
                activeDesktopMenu === "convert"
                  ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                  : "text-[var(--color-navy)] hover:bg-[var(--color-bg-light)] hover:text-[var(--color-royal-blue)]"
              )}
            >
              <span>{t("nav.convert")}</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-150",
                  activeDesktopMenu === "convert" && "rotate-180"
                )}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* All Tools Mega Dropdown Trigger */}
          <div onMouseEnter={() => openDesktopMenu("all")}>
            <button
              type="button"
              aria-expanded={activeDesktopMenu === "all"}
              aria-controls="desktop-mega-menu"
              onClick={() => handleDesktopTriggerClick("all")}
              className={cn(
                "wh-transition inline-flex items-center gap-1 rounded-[8px] px-3 py-2 text-[13px] font-bold uppercase tracking-wide whitespace-nowrap cursor-pointer",
                activeDesktopMenu === "all" || pathname === "/tools"
                  ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                  : "text-[var(--color-navy)] hover:bg-[var(--color-bg-light)] hover:text-[var(--color-royal-blue)]"
              )}
            >
              <span>{t("nav.all")}</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-150",
                  activeDesktopMenu === "all" && "rotate-180"
                )}
                aria-hidden="true"
              />
            </button>
          </div>

          <Link
            href="/workflow"
            aria-current={pathname === "/workflow" ? "page" : undefined}
            onMouseEnter={() => setActiveDesktopMenu(null)}
            onClick={() => setActiveDesktopMenu(null)}
            className={cn(
              "wh-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-2 text-[13px] font-bold uppercase tracking-wide whitespace-nowrap",
              pathname === "/workflow"
                ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)] underline decoration-2 underline-offset-4"
                : "text-[var(--color-royal-blue)] bg-[var(--color-bg-light)] hover:bg-[#E1EEFF]"
            )}
          >
            <Workflow className="h-4 w-4" aria-hidden="true" />
            <span>{t("nav.workflow")}</span>
          </Link>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex items-center rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-0.5"
          >
            <Globe className="hidden sm:block ml-2 mr-1 h-4 w-4 text-[var(--color-navy)]/80" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setLocale("en")}
              aria-pressed={locale === "en"}
              className={cn(
                "rounded-[6px] px-2 sm:px-2.5 py-1 text-xs font-bold cursor-pointer wh-transition",
                locale === "en"
                  ? "bg-white text-[var(--color-royal-blue)] shadow-xs"
                  : "text-[var(--color-navy)]/80 hover:text-[var(--color-navy)]"
              )}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale("hi")}
              aria-pressed={locale === "hi"}
              className={cn(
                "rounded-[6px] px-2 sm:px-2.5 py-1 text-xs font-bold cursor-pointer wh-transition",
                locale === "hi"
                  ? "bg-white text-[var(--color-royal-blue)] shadow-xs"
                  : "text-[var(--color-navy)]/80 hover:text-[var(--color-navy)]"
              )}
            >
              हिन्दी
            </button>
          </div>

          <IconButton
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-panel"
            variant="secondary"
            size="sm"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </IconButton>
        </div>
      </div>

      {/* Desktop Multi-Column Mega Dropdown */}
      {activeDesktopMenu && (
        <div
          id="desktop-mega-menu"
          onMouseEnter={clearCloseTimer}
          onMouseLeave={scheduleCloseDesktopMenu}
          className="hidden lg:block absolute left-0 right-0 top-full z-50 px-6 pt-1"
        >
          <div
            className={cn(
              "mx-auto rounded-[16px] border border-[var(--color-border-soft)] bg-white p-6 shadow-2xl",
              activeDesktopMenu === "convert" ? "max-w-4xl" : "max-w-7xl"
            )}
          >
            <div
              className={cn(
                "grid gap-5",
                activeDesktopMenu === "convert" ? "grid-cols-3" : "grid-cols-6"
              )}
            >
              {activeColumns.map((col) => {
                const tools = resolveColumnTools(col.slugs);
                return (
                  <div key={col.headingEn} className="space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                      {locale === "hi" ? col.headingHi : col.headingEn}
                    </div>
                    <ul className="space-y-1">
                      {tools.map((tool) => (
                        <li key={tool.slug}>
                          <Link
                            href={getToolHref(tool)}
                            onClick={() => setActiveDesktopMenu(null)}
                            className="group flex items-center gap-2 rounded-[8px] px-1.5 py-1.5 text-[13px] font-semibold text-[var(--color-navy)] hover:bg-[var(--color-bg-light)] hover:text-[var(--color-royal-blue)] wh-transition"
                          >
                            <ToolIcon
                              slug={tool.slug}
                              name={tool.name}
                              className="h-5 w-5 shrink-0"
                            />
                            <span className="leading-snug">
                              {locale === "hi" ? tool.nameHi : tool.name}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[var(--color-border-soft)] pt-3.5 text-xs font-semibold">
              <Link
                href="/tools"
                onClick={() => setActiveDesktopMenu(null)}
                className="inline-flex items-center gap-1.5 text-[var(--color-royal-blue)] hover:underline"
              >
                <span>{locale === "hi" ? "सभी 40 टूल्स देखें" : "Browse all 40 tools"}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/workflow"
                onClick={() => setActiveDesktopMenu(null)}
                className="inline-flex items-center gap-1.5 text-[var(--color-navy)] hover:text-[var(--color-royal-blue)] hover:underline"
              >
                <Workflow className="h-3.5 w-3.5 text-[var(--color-royal-blue)]" aria-hidden="true" />
                <span>
                  {locale === "hi"
                    ? "वर्कफ़्लो बिल्डर में कई स्टेप्स जोड़ें"
                    : "Chain multiple steps in Workflow Builder"}
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-panel"
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-[var(--color-border-soft)] bg-white px-4 py-3 shadow-lg lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {primaryLinks.map((item) => {
              const isCurrent = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "min-h-11 flex items-center gap-2 rounded-[8px] px-3 py-2 text-sm font-bold",
                    isCurrent
                      ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                      : "text-[var(--color-navy)] hover:bg-[var(--color-bg-light)]"
                  )}
                >
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {/* Mobile expandable Convert dropdown */}
            <div>
              <button
                type="button"
                aria-expanded={mobileExpandedMenu === "convert"}
                onClick={() =>
                  setMobileExpandedMenu((prev) => (prev === "convert" ? null : "convert"))
                }
                className="min-h-11 w-full flex items-center justify-between rounded-[8px] px-3 py-2 text-sm font-bold text-[var(--color-navy)] hover:bg-[var(--color-bg-light)] cursor-pointer"
              >
                <span>{t("nav.convert")}</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 transition-transform",
                    mobileExpandedMenu === "convert" && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </button>
              {mobileExpandedMenu === "convert" && (
                <div className="mt-1 mb-2 ml-2 space-y-3 border-l-2 border-[var(--color-border-soft)] pl-3">
                  {CONVERT_COLUMNS.map((col) => (
                    <div key={col.headingEn} className="space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                        {locale === "hi" ? col.headingHi : col.headingEn}
                      </div>
                      {resolveColumnTools(col.slugs).map((tool) => (
                        <Link
                          key={tool.slug}
                          href={getToolHref(tool)}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center gap-2 py-1.5 text-sm font-medium text-[var(--color-navy)] hover:text-[var(--color-royal-blue)]"
                        >
                          <ToolIcon slug={tool.slug} name={tool.name} className="h-4 w-4 shrink-0" />
                          <span>{locale === "hi" ? tool.nameHi : tool.name}</span>
                        </Link>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Mobile expandable All Tools dropdown */}
            <div>
              <button
                type="button"
                aria-expanded={mobileExpandedMenu === "all"}
                onClick={() =>
                  setMobileExpandedMenu((prev) => (prev === "all" ? null : "all"))
                }
                className="min-h-11 w-full flex items-center justify-between rounded-[8px] px-3 py-2 text-sm font-bold text-[var(--color-navy)] hover:bg-[var(--color-bg-light)] cursor-pointer"
              >
                <span>{t("nav.all")}</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 transition-transform",
                    mobileExpandedMenu === "all" && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </button>
              {mobileExpandedMenu === "all" && (
                <div className="mt-1 mb-2 ml-2 space-y-3 border-l-2 border-[var(--color-border-soft)] pl-3">
                  {ALL_TOOLS_COLUMNS.map((col) => (
                    <div key={col.headingEn} className="space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                        {locale === "hi" ? col.headingHi : col.headingEn}
                      </div>
                      {resolveColumnTools(col.slugs).map((tool) => (
                        <Link
                          key={tool.slug}
                          href={getToolHref(tool)}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center gap-2 py-1.5 text-sm font-medium text-[var(--color-navy)] hover:text-[var(--color-royal-blue)]"
                        >
                          <ToolIcon slug={tool.slug} name={tool.name} className="h-4 w-4 shrink-0" />
                          <span>{locale === "hi" ? tool.nameHi : tool.name}</span>
                        </Link>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/workflow"
              aria-current={pathname === "/workflow" ? "page" : undefined}
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "min-h-11 flex items-center gap-2 rounded-[8px] px-3 py-2 text-sm font-bold",
                pathname === "/workflow"
                  ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                  : "text-[var(--color-royal-blue)] bg-[var(--color-bg-light)]"
              )}
            >
              <Workflow className="h-4 w-4 text-[var(--color-royal-blue)]" aria-hidden="true" />
              <span>{t("nav.workflow")}</span>
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
