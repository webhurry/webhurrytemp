import React from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { GUIDES } from "@/lib/guides-data";
import { SITE_NAME, SITE_TAGLINE, buildCanonicalUrl } from "@/lib/seo/metadata";
import { SearchBar } from "@/components/tools/SearchBar";
import { Accordion } from "@/components/ui/Accordion";
import { HomeHeroCopy, RecentToolsBand } from "@/components/home/HomeClientSections";
import { HomeToolsBrowser } from "@/components/home/HomeToolsBrowser";

const HOME_FAQS = [
  {
    question: "Are my files uploaded to a server?",
    answer:
      "No. Every tool runs right on your phone or computer inside your browser, so your files never leave your device.",
  },
  {
    question: "Do I need an account or login?",
    answer: "Never. Every tool is 100% free with zero sign-up and no watermarks.",
  },
  {
    question: "Does Webhurry support Office conversion, A4 passport sheets, Universal File Opener & AI tools?",
    answer:
      "Yes — Webhurry runs Word/Excel/PPT <-> PDF converters, a Universal File Opener (preview PDF, DOCX, XLSX, PPTX, ZIP, video, audio & code without external apps), neural AI background removal with face protection, one-side A4 passport photo print sheets (4 to 40+ copies), EMI schedules, and Hindi + English OCR right on your device.",
  },
  {
    question: "Do Merge PDF or Image to PDF reduce image quality automatically?",
    answer:
      "Never. Merge PDF and Image-to-PDF embed your original files losslessly without unwanted auto-compression. Use Compress PDF or Compress Image only when you explicitly want to shrink file size.",
  },
];

export default function HomePage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQS.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: buildCanonicalUrl("/"),
    description: SITE_TAGLINE,
    potentialAction: {
      "@type": "SearchAction",
      target: `${buildCanonicalUrl("/tools")}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />

      {/* Clean Minimal Hero + Immediate Tool Grid */}
      <section className="pt-4 pb-10 sm:pt-8 sm:pb-14">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center text-center">
            <HomeHeroCopy />

            <div className="mt-4 flex w-full justify-center">
              <SearchBar className="max-w-lg" />
            </div>

            <RecentToolsBand />
          </div>

          <div id="tools-grid" className="mt-6 scroll-mt-20">
            <HomeToolsBrowser />
          </div>
        </div>
      </section>

      {/* Slim 1-Line Privacy Strip */}
      <section
        aria-labelledby="privacy-band-heading"
        className="border-t border-[var(--color-border-soft)] bg-[#1B2335] py-6 text-white"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-[var(--color-sky-cyan)] shrink-0" aria-hidden="true" />
            <h2 id="privacy-band-heading" className="text-sm sm:text-base font-bold text-white">
              100% Free · Zero data saved or uploaded · India&apos;s fastest on-device document tools
            </h2>
          </div>
          <Link
            href="/privacy"
            className="text-xs sm:text-sm font-bold text-[var(--color-sky-cyan)] hover:underline"
          >
            Privacy Policy →
          </Link>
        </div>
      </section>

      {/* Compact Guides Strip */}
      <section aria-labelledby="guides-teaser-heading" className="border-t border-[var(--color-border-soft)] bg-white/80 py-9">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 id="guides-teaser-heading" className="wh-h3">
              Guides
            </h2>
            <Link
              href="/guides"
              className="inline-flex items-center gap-1 text-sm font-bold text-[var(--color-royal-blue)] hover:underline"
            >
              <span>All guides</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {GUIDES.slice(0, 3).map((guide) => (
              <Link
                key={guide.slug}
                href={`/guides/${guide.slug}`}
                className="group rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4 hover:border-[var(--color-electric-blue)] wh-transition"
              >
                <span className="text-xs font-bold text-[var(--color-royal-blue)]">
                  {guide.categoryLabel}
                </span>
                <h3 className="mt-1 text-sm font-bold text-[var(--color-navy)] group-hover:text-[var(--color-royal-blue)]">
                  {guide.title}
                </h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Compact Collapsed FAQ */}
      <section
        aria-labelledby="home-faq-heading"
        className="border-t border-[var(--color-border-soft)] bg-[var(--color-bg-light)] py-9"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 id="home-faq-heading" className="wh-h3 mb-4 text-center">
            FAQ
          </h2>
          <Accordion items={HOME_FAQS} headingLevel="h3" defaultOpenFirst={false} />
        </div>
      </section>
    </>
  );
}
