"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { CATEGORIES, CATEGORY_ORDER, getToolHref, getToolsByCategory } from "@/lib/tool-registry";
import { useI18n } from "@/lib/i18n";
import { BrandLogo } from "./BrandLogo";

export function Footer() {
  const { locale, setLocale } = useI18n();

  return (
    <footer className="mt-auto border-t border-[var(--color-border-soft)] bg-[var(--color-navy)] text-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-6">
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" aria-label="Webhurry Home" className="inline-block">
              <BrandLogo variant="white" />
            </Link>
            <p className="text-xs leading-relaxed text-[#CBD5E1] max-w-xs">
              India&apos;s fastest free, private PDF, image &amp; form tools.
            </p>
            <div className="inline-flex items-center gap-2 rounded-[8px] border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white">
              <ShieldCheck className="h-4 w-4 text-[var(--color-sky-cyan)] shrink-0" aria-hidden="true" />
              <span>100% Free · No data saved · No sign-up</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:col-span-4">
            {CATEGORY_ORDER.map((catId) => {
              const cat = CATEGORIES[catId];
              const tools = getToolsByCategory(catId).slice(0, 4);
              return (
                <div key={catId} className="space-y-2.5 sm:space-y-3">
                  <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-[var(--color-sky-cyan)]">
                    {locale === "hi" ? cat.nameHi : cat.name}
                  </h2>
                  <ul className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-[#CBD5E1]">
                    {tools.map((tool) => (
                      <li key={tool.slug}>
                        <Link
                          href={getToolHref(tool)}
                          className="hover:text-white hover:underline rounded-[4px]"
                        >
                          {locale === "hi" ? tool.nameHi : tool.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-8 text-xs text-[#CBD5E1] sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-4">
            <span>© 2026 Webhurry</span>
            <Link href="/workflow" className="hover:text-white hover:underline">
              Workflow Builder
            </Link>
            <Link href="/guides" className="hover:text-white hover:underline">
              Guides
            </Link>
            <Link href="/privacy" className="hover:text-white hover:underline">
              Privacy Policy
            </Link>
            <Link href="/cookies" className="hover:text-white hover:underline">
              Cookie Policy
            </Link>
            <Link href="/terms" className="hover:text-white hover:underline">
              Terms &amp; Conditions
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <span>Built for India &amp; Global Privacy (DPDP &amp; GDPR aligned)</span>
            <button
              type="button"
              onClick={() => setLocale(locale === "en" ? "hi" : "en")}
              className="rounded-[6px] border border-white/25 px-2.5 py-1 font-semibold text-white hover:bg-white/10 cursor-pointer"
            >
              {locale === "en" ? "हिन्दी में देखें" : "Switch to English"}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
