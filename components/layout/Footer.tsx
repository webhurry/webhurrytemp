"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  Globe,
  Lock,
  ShieldCheck,
  UserCheck,
  Zap,
} from "lucide-react";
import { SUPPORTED_LANGUAGES, useI18n } from "@/lib/i18n";
import { TOOL_REGISTRY } from "@/lib/tool-registry";
import { cn } from "@/lib/utils";

function LinkedInIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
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

interface FooterColumn {
  title: string;
  links: { label: string; href: string }[];
}

const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: "PRODUCT",
    links: [
      { label: "Home", href: "/" },
      { label: `All ${TOOL_REGISTRY.length} Tools`, href: "/tools" },
      { label: "Workflow Builder", href: "/workflow" },
      { label: "Practical Guides", href: "/guides" },
      { label: "About Us", href: "/about" },
    ],
  },
  {
    title: "PDF TOOLS",
    links: [
      { label: "Merge PDF", href: "/merge-pdf" },
      { label: "Split PDF", href: "/split-pdf" },
      { label: "Compress PDF", href: "/compress-pdf" },
      { label: "Rotate PDF", href: "/rotate-pdf" },
      { label: "Sign PDF", href: "/sign-pdf" },
    ],
  },
  {
    title: "CONVERT & IMAGE",
    links: [
      { label: "Universal File Opener", href: "/file-opener" },
      { label: "Word <-> PDF", href: "/word-to-pdf" },
      { label: "Excel <-> PDF", href: "/excel-to-pdf" },
      { label: "PPT to PDF", href: "/ppt-to-pdf" },
      { label: "PDF to JPG", href: "/pdf-to-jpg" },
      { label: "Image to PDF", href: "/image-to-pdf" },
      { label: "Remove Background", href: "/remove-background" },
      { label: "Watermark Remover", href: "/watermark-remover" },
    ],
  },
  {
    title: "INDIAN DOCS",
    links: [
      { label: "Drive Search", href: "/drive-search" },
      { label: "Passport Photo Resizer", href: "/passport-photo-resizer" },
      { label: "Passport Photo A4 Sheet", href: "/passport-photo-sheet-maker" },
      { label: "Signature Resizer", href: "/signature-resizer" },
      { label: "Reduce Image KB", href: "/reduce-image-size-kb" },
      { label: "Hindi OCR", href: "/hindi-ocr" },
      { label: "EMI Calculator", href: "/emi-calculator" },
      { label: "LinkedIn Rewind 2026", href: "/linkedin-rewind" },
    ],
  },
  {
    title: "LEGAL & SITE",
    links: [
      { label: "About Webhurry", href: "/about" },
      { label: "Contact Us", href: "/contact" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Cookie Policy", href: "/cookies" },
      { label: "Terms & Conditions", href: "/terms" },
      { label: "Sitemap (XML)", href: "/sitemap.xml" },
    ],
  },
];

export function Footer() {
  const { locale, setLocale } = useI18n();
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const langContainerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedByHoverAtRef = useRef<number>(0);

  const activeLanguage =
    SUPPORTED_LANGUAGES.find((item) => item.code === locale) ?? SUPPORTED_LANGUAGES[0];

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openLangMenuByHover = () => {
    clearCloseTimer();
    setLangMenuOpen((prev) => {
      if (!prev) openedByHoverAtRef.current = Date.now();
      return true;
    });
  };

  const scheduleCloseLangMenu = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setLangMenuOpen(false);
    }, 140);
  };

  const handleLangTriggerClick = () => {
    clearCloseTimer();
    setLangMenuOpen((prev) => {
      if (prev && Date.now() - openedByHoverAtRef.current < 450) {
        return true;
      }
      return !prev;
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLangMenuOpen(false);
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (langContainerRef.current && !langContainerRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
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

  return (
    <footer className="mt-auto">
      {/* Light Eye-Comfort Pre-Footer Trust Strip */}
      <div className="border-t border-[var(--color-border-soft)] bg-white py-9 sm:py-12">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-xl sm:text-3xl font-bold tracking-[-0.02em] text-[var(--color-navy)]">
            {locale === "hi"
              ? "लाखों उपयोगकर्ताओं के लिए तेज़, सुरक्षित दस्तावेज़ टूल्स"
              : "The PDF & document tools trusted by users everywhere"}
          </h2>
          <p className="mx-auto mt-2.5 max-w-2xl text-xs sm:text-[15px] leading-relaxed text-[var(--color-text-muted)]">
            {locale === "hi"
              ? "100% मुफ़्त और सबसे तेज़ — आपकी फ़ाइलें सीधे आपके डिवाइस पर प्रोसेस होती हैं और कोई डेटा सेव नहीं होता।"
              : "Webhurry lets you merge, split, compress, convert, and prepare your files cleanly inside your browser — 100% free with zero uploads saved."}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-6 sm:gap-12 text-xs sm:text-sm font-semibold text-[var(--color-navy)]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#087BFA]" aria-hidden="true" />
              <span>On-Device Processing</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-[#15803D]" aria-hidden="true" />
              <span>Zero Data Saved</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-[#D97706]" aria-hidden="true" />
              <span>100% Free Forever</span>
            </div>
          </div>
        </div>
      </div>

      {/* Clean Matte Dark Charcoal Footer (No Brand Logo) */}
      <div className="bg-[#2D2E36] text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-6">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title} className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                  {col.title}
                </h2>
                <ul className="space-y-2 text-xs sm:text-sm text-[#D1D5DB]">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="hover:text-[#42ADFB] hover:underline wh-transition"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {/* Clean Support & Developer Column */}
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                CONTACT &amp; DEVELOPER
              </h2>
              <ul className="space-y-2 text-xs sm:text-sm text-[#D1D5DB]">
                <li>
                  <a
                    href="mailto:contact@webhurry.com"
                    className="inline-flex items-center gap-1.5 font-medium text-[#42ADFB] hover:underline whitespace-nowrap wh-transition"
                  >
                    contact@webhurry.com
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.linkedin.com/in/kishannishad"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-baseline gap-1.5 font-medium text-white hover:text-[#42ADFB] hover:underline whitespace-nowrap wh-transition"
                  >
                    <span>Kishan Nishad</span>
                    <span className="text-xs font-normal text-[#9CA3AF]">(Founder)</span>
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.linkedin.com/company/officialwebhurry/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#42ADFB] hover:underline wh-transition"
                  >
                    Webhurry on LinkedIn
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.instagram.com/officialwebhurry/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#42ADFB] hover:underline wh-transition"
                  >
                    Webhurry on Instagram
                  </a>
                </li>
                <li className="text-xs text-[#9CA3AF]">
                  100% Free · Zero data saved
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar: Hover Language Switcher Left · Developer Socials & Copyright Right */}
          <div className="mt-10 flex flex-col items-start justify-between gap-5 border-t border-white/15 pt-6 sm:flex-row sm:items-center">
            {/* Hover / Click Multi-Language Dropdown (Same bottom-left slot) */}
            <div
              ref={langContainerRef}
              onMouseEnter={openLangMenuByHover}
              onMouseLeave={scheduleCloseLangMenu}
              className="relative"
            >
              {langMenuOpen && (
                <div
                  id="footer-language-menu"
                  role="menu"
                  aria-label="Select website language"
                  onMouseEnter={clearCloseTimer}
                  onMouseLeave={scheduleCloseLangMenu}
                  className="absolute bottom-full left-0 z-50 mb-2 w-60 rounded-[12px] border border-white/20 bg-[#1F2027] p-2 shadow-2xl"
                >
                  <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                    Choose Language
                  </div>
                  <div className="grid grid-cols-1 gap-0.5">
                    {SUPPORTED_LANGUAGES.map((lang) => {
                      const selected = lang.code === locale;
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          onClick={() => {
                            setLocale(lang.code);
                            setLangMenuOpen(false);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-left text-xs font-medium cursor-pointer wh-transition",
                            selected
                              ? "bg-[#087BFA]/20 text-[#42ADFB]"
                              : "text-white hover:bg-white/10"
                          )}
                        >
                          <span>
                            {lang.nativeName}
                            {lang.nativeName !== lang.name && (
                              <span className="ml-1.5 text-[#9CA3AF]">({lang.name})</span>
                            )}
                          </span>
                          {selected && <Check className="h-3.5 w-3.5 text-[#42ADFB]" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                aria-expanded={langMenuOpen}
                aria-controls="footer-language-menu"
                aria-haspopup="menu"
                onClick={handleLangTriggerClick}
                className="inline-flex min-h-10 min-w-[146px] items-center justify-between gap-2 rounded-[8px] border border-white/25 bg-[#24252C] px-3.5 py-2 text-xs font-semibold text-white hover:border-[#42ADFB] cursor-pointer wh-transition"
              >
                <span className="inline-flex items-center gap-2">
                  <Globe className="h-4 w-4 text-[#D1D5DB]" aria-hidden="true" />
                  <span>{activeLanguage.nativeName}</span>
                </span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-[#D1D5DB] transition-transform duration-150",
                    langMenuOpen && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </button>
            </div>

            {/* Social Logos & Copyright */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#D1D5DB]">
              <div className="flex items-center gap-2.5">
                <a
                  href="https://www.linkedin.com/company/officialwebhurry/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Webhurry official page on LinkedIn"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white hover:border-[#0A66C2] hover:bg-[#0A66C2] wh-transition"
                >
                  <LinkedInIcon className="h-4 w-4" />
                </a>
                <a
                  href="https://www.instagram.com/officialwebhurry/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Webhurry official page on Instagram"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white hover:border-[#E1306C] hover:bg-[#E1306C] wh-transition"
                >
                  <InstagramIcon className="h-4 w-4" />
                </a>
                <a
                  href="https://www.linkedin.com/in/kishannishad"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Founder Kishan Nishad LinkedIn profile"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white hover:border-[#42ADFB] hover:bg-[#087BFA] wh-transition"
                >
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>

              <span>© 2026 Webhurry · Built for Privacy (DPDP &amp; GDPR)</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
