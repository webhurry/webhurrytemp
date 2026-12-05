"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, ShieldCheck, UserCheck } from "lucide-react";
import { CATEGORIES, CATEGORY_ORDER, getToolHref, getToolsByCategory } from "@/lib/tool-registry";
import { useI18n } from "@/lib/i18n";

function LinkedInIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
    </svg>
  );
}

function InstagramIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function Footer() {
  const { locale, setLocale } = useI18n();

  return (
    <footer className="mt-auto border-t border-[#E2E8F0] bg-[#F8FAFC] text-[#33333B]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:py-11 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Unique Trust & Developer Card (No Brand Logo) */}
          <div className="lg:col-span-4 rounded-[14px] border border-[#E2E8F0] bg-white p-4 sm:p-5 space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-[11px] font-bold text-[#15803D]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {locale === "hi"
                  ? "100% मुफ़्त · कोई डेटा सेव नहीं"
                  : "100% Free · No data saved · On your device"}
              </span>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-[#52525B]">
              {locale === "hi"
                ? "भारत के सबसे तेज़ और सुरक्षित PDF, इमेज और परीक्षा फ़ॉर्म टूल्स — बिना लॉगिन के।"
                : "India's fastest document, PDF, image & form tools — completely free with zero uploads."}
            </p>

            <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
                Connect &amp; Developer
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href="https://www.linkedin.com/company/officialwebhurry/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Webhurry official page on LinkedIn"
                  className="wh-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#33333B] hover:border-[#0A66C2] hover:bg-white hover:text-[#0A66C2]"
                >
                  <LinkedInIcon className="h-3.5 w-3.5 text-[#0A66C2]" />
                  <span>LinkedIn</span>
                </a>

                <a
                  href="https://www.instagram.com/officialwebhurry/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Webhurry official page on Instagram"
                  className="wh-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#33333B] hover:border-[#E1306C] hover:bg-white hover:text-[#C13584]"
                >
                  <InstagramIcon className="h-3.5 w-3.5 text-[#C13584]" />
                  <span>Instagram</span>
                </a>

                <a
                  href="https://www.linkedin.com/in/kishannishad"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Founder Kishan Nishad LinkedIn profile"
                  className="wh-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#33333B] hover:border-[var(--color-royal-blue)] hover:bg-white hover:text-[var(--color-royal-blue)]"
                >
                  <UserCheck className="h-3.5 w-3.5 text-[var(--color-royal-blue)]" aria-hidden="true" />
                  <span>Founder: Kishan Nishad</span>
                  <ArrowUpRight className="h-3 w-3 opacity-70" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Minimal Subtle-Gray Tool Directory */}
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:col-span-8 lg:pl-4">
            {CATEGORY_ORDER.map((catId) => {
              const cat = CATEGORIES[catId];
              const tools = getToolsByCategory(catId).slice(0, 4);
              return (
                <div key={catId} className="space-y-2.5 sm:space-y-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#33333B]">
                    {locale === "hi" ? cat.nameHi : cat.name}
                  </h2>
                  <ul className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-[#52525B]">
                    {tools.map((tool) => (
                      <li key={tool.slug}>
                        <Link
                          href={getToolHref(tool)}
                          className="hover:text-[var(--color-royal-blue)] hover:underline rounded-[4px] wh-transition"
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

        {/* Clean Bottom Legal & Language Strip */}
        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-[#E2E8F0] pt-6 text-xs text-[#52525B] sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-semibold text-[#33333B]">© 2026 Webhurry</span>
            <Link href="/workflow" className="hover:text-[var(--color-royal-blue)] hover:underline">
              Workflow Builder
            </Link>
            <Link href="/guides" className="hover:text-[var(--color-royal-blue)] hover:underline">
              Guides
            </Link>
            <Link href="/privacy" className="hover:text-[var(--color-royal-blue)] hover:underline">
              Privacy Policy
            </Link>
            <Link href="/cookies" className="hover:text-[var(--color-royal-blue)] hover:underline">
              Cookie Policy
            </Link>
            <Link href="/terms" className="hover:text-[var(--color-royal-blue)] hover:underline">
              Terms &amp; Conditions
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span>Built for India &amp; Global Privacy (DPDP &amp; GDPR)</span>
            <button
              type="button"
              onClick={() => setLocale(locale === "en" ? "hi" : "en")}
              className="rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-1.5 font-semibold text-[#33333B] hover:border-[var(--color-royal-blue)] hover:text-[var(--color-royal-blue)] cursor-pointer wh-transition"
            >
              {locale === "en" ? "हिन्दी में देखें" : "Switch to English"}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
