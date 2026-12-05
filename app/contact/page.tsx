import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight, Mail, MessageSquare, ShieldAlert } from "lucide-react";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact Webhurry — Support, Bug Reports & Feedback",
  description:
    "Need help with a Webhurry PDF, image, OCR, or Drive Search tool? Contact support directly at contact@webhurry.com or connect on LinkedIn and Instagram.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <div className="py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Contact Us" }]} />

        <header className="mb-8 space-y-3">
          <h1 className="wh-h1">Contact &amp; Support</h1>
          <p className="text-base sm:text-lg leading-relaxed text-[var(--color-text-muted)] max-w-2xl">
            Have a question, feature request, partnership inquiry, or bug report? Reach our team directly by email or official channels below.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Card padding="lg" className="space-y-4">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="wh-h3">Email Support</h2>
            <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
              For tool help, accessibility feedback, privacy questions, or suggestions, email us anytime:
            </p>
            <div>
              <a
                href="mailto:contact@webhurry.com"
                className="inline-flex items-center gap-2 rounded-[8px] wh-cta-gradient px-4 py-2.5 text-sm font-bold text-white"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>contact@webhurry.com</span>
              </a>
            </div>
          </Card>

          <Card padding="lg" className="space-y-4">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]">
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="wh-h3">Official Social &amp; Developer Links</h2>
            <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
              Follow updates or reach founder Kishan Nishad across our official profiles:
            </p>
            <ul className="space-y-2.5 text-sm font-semibold">
              <li>
                <a
                  href="https://www.linkedin.com/company/officialwebhurry/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[var(--color-royal-blue)] hover:underline"
                >
                  <span>Webhurry Official LinkedIn</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.instagram.com/officialwebhurry/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[var(--color-royal-blue)] hover:underline"
                >
                  <span>Webhurry Official Instagram</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.linkedin.com/in/kishannishad"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[var(--color-royal-blue)] hover:underline"
                >
                  <span>Founder: Kishan Nishad (LinkedIn)</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </Card>
        </div>

        <Card padding="lg" className="mt-6 space-y-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-electric-blue)]" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-[var(--color-navy)]">
                Tips When Reporting a Tool Issue
              </h2>
              <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
                Please include the tool name (for example <em>Compress PDF</em> or <em>Drive Search</em>), your browser/device (e.g., Chrome on Android), and a short description of what happened.{" "}
                <strong>Do not email confidential ID cards, financial statements, or passwords.</strong>
              </p>
              <p className="pt-1 text-xs text-[var(--color-text-muted)]">
                You may also find quick answers in our{" "}
                <Link href="/guides" className="text-[var(--color-royal-blue)] underline">
                  Document Guides
                </Link>
                ,{" "}
                <Link href="/privacy" className="text-[var(--color-royal-blue)] underline">
                  Privacy Policy
                </Link>
                , and{" "}
                <Link href="/about" className="text-[var(--color-royal-blue)] underline">
                  About Webhurry
                </Link>{" "}
                pages.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
