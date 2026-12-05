import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = buildPageMetadata({
  title: "Terms & Conditions — Honest Disclaimers & Usage | Webhurry",
  description:
    "Terms of use for Webhurry, covering on-device processing, visual signature notes, best-effort PDF repair, and portal requirement checks.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <div className="bg-[var(--color-bg-light)] py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Terms & Conditions" }]} />
        <h1 className="wh-h1 mb-3">Terms &amp; Conditions</h1>
        <p className="mb-8 text-sm text-[var(--color-navy)]/80">
          Effective Date: December 2, 2026
        </p>

        <Card padding="lg" className="space-y-6 text-sm sm:text-base leading-relaxed text-[var(--color-navy)]">
          <section className="space-y-2">
            <h2 className="wh-h3">1. Service Description</h2>
            <p>
              Webhurry provides free browser-based PDF, image, OCR, and document preparation utilities &ldquo;as is&rdquo;. You remain solely responsible for verifying output files before submitting them to banks, courts, universities, or government portals.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="wh-h3">2. Specific Functional Disclosures</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>Visual Signatures:</strong> Our Sign PDF tool adds a visual image of your signature onto pages. It is not a legally certified digital signature or Aadhaar eSign certificate.
              </li>
              <li>
                <strong>Unlock PDF:</strong> Requires the valid existing password. Webhurry prohibits using the platform to break into files you do not have permission to open.
              </li>
              <li>
                <strong>Best-Effort Repair:</strong> Severely damaged or incomplete PDF files cannot always be recovered on your device.
              </li>
              <li>
                <strong>Portal Specifications:</strong> Indian exam and government portal photo/PDF size requirements change periodically; always double-check official notifications alongside our editable presets.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="wh-h3">3. Acceptable Use</h2>
            <p>
              You agree not to automate abusive scraping, disrupt service availability, or present Webhurry visual signatures as legally certified digital signatures where official certification is required.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="wh-h3">4. Contact Us</h2>
            <p>
              For support, bug reports, or general inquiries, email us at{" "}
              <a
                href="mailto:contact@webhurry.com"
                className="font-semibold text-[var(--color-royal-blue)] underline"
              >
                contact@webhurry.com
              </a>
              .
            </p>
          </section>
        </Card>
      </div>
    </div>
  );
}
