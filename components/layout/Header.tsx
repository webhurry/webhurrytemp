"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Globe, Workflow } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { IconButton } from "@/components/ui/IconButton";
import { BrandLogo } from "./BrandLogo";

export function Header() {
  const pathname = usePathname();
  const { locale, setLocale, t } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { href: "/merge-pdf", label: locale === "hi" ? "PDF मर्ज" : "Merge PDF" },
    { href: "/split-pdf", label: locale === "hi" ? "PDF स्प्लिट" : "Split PDF" },
    { href: "/compress-pdf", label: locale === "hi" ? "PDF कंप्रेस" : "Compress PDF" },
    { href: "/#category-convert", label: t("nav.convert") },
    { href: "/#category-indian-docs", label: t("nav.indian") },
    { href: "/workflow", label: t("nav.workflow"), highlight: true },
    { href: "/tools", label: t("nav.all") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border-soft)] bg-white/95 backdrop-blur-sm">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 py-2.5 sm:px-6 sm:py-3 lg:px-8">
        <Link
          href="/"
          aria-label="Webhurry Home"
          className="flex shrink-0 items-center rounded-[8px]"
        >
          <BrandLogo variant="horizontal" />
        </Link>

        <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => {
            const isCurrent =
              item.href !== "/" &&
              !item.href.startsWith("/#") &&
              pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "wh-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-2 text-[13px] font-bold uppercase tracking-wide whitespace-nowrap",
                  isCurrent
                    ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)] underline decoration-2 underline-offset-4"
                    : item.highlight
                    ? "text-[var(--color-royal-blue)] bg-[var(--color-bg-light)] hover:bg-[#E1EEFF]"
                    : "text-[var(--color-navy)] hover:bg-[var(--color-bg-light)] hover:text-[var(--color-royal-blue)]"
                )}
              >
                {item.highlight && <Workflow className="h-4 w-4" aria-hidden="true" />}
                <span>{item.label}</span>
              </Link>
            );
          })}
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

      {mobileMenuOpen && (
        <div
          id="mobile-nav-panel"
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-[var(--color-border-soft)] bg-white px-4 py-3 shadow-lg lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isCurrent =
                item.href !== "/" &&
                !item.href.startsWith("/#") &&
                pathname === item.href;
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
                  {item.highlight && <Workflow className="h-4 w-4 text-[var(--color-royal-blue)]" aria-hidden="true" />}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
