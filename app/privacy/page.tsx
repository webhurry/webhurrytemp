import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy — Zero-Upload Document Processing | Webhurry",
  description:
    "Clear, honest Privacy Policy explaining how Webhurry keeps your files strictly on your device, your DPDP Act & GDPR rights, and ad/analytics transparency.",
  path: "/privacy",
});

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-[var(--color-bg-light)] py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Privacy Policy" }]} />
        <h1 className="wh-h1 mb-3">Privacy Policy</h1>
        <p className="mb-8 text-sm text-[var(--color-navy)]/80">
          Effective Date: December 2, 2026 · Applies to Webhurry
        </p>

        <Card padding="lg" className="space-y-6 text-sm sm:text-base leading-relaxed text-[var(--color-navy)]">
          <section className="space-y-2">
            <h2 className="wh-h3">1. How Your Files Are Handled</h2>
            <p>
              Every document, PDF, and image tool on Webhurry runs completely inside the web browser on your own phone or computer.
            </p>
            <p>
              <strong>We do not upload, transfer, log, or store your PDFs, photos, signatures, or passwords on any Webhurry server.</strong> Your files stay on your device only while you work with them and clear automatically when you start over or close/refresh the browser tab.
            </p>
            <p>
              <em>Office, OCR &amp; AI packs:</em> Word/Excel/PowerPoint conversions, Universal File Opener previews, Hindi/English OCR, neural background removal, and face detection run locally in your browser; open client-side WASM/model files may be cached on first AI/OCR use while your personal files, faces, and documents themselves never leave your device.
            </p>
            <p>
              <em>Transparency commitment:</em> Right now, every active file, Office conversion, and preview tool on Webhurry runs 100% on your device with zero uploads or server storage. If any future feature ever uses external compute, it will require explicit opt-in before selecting files.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="wh-h3">2. Accounts &amp; Personal Data</h2>
            <p>
              Webhurry requires no sign-up or login, and collects no names, email addresses, or ID card details to run any tool.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="wh-h3">3. Saved Preferences on Your Device</h2>
            <p>
              We save only two small optional settings directly in your browser: your chosen language (English or Hindi) and your recently opened tool shortcuts. Neither leaves your device or is sent to our servers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="wh-h3">4. Aggregate Analytics &amp; Advertising</h2>
            <p>
              When enabled, basic website analytics (with IP masking) may count general page visits and which tools are opened most. We never track or send filenames, file sizes, passwords, or anything inside your documents.
            </p>
            <p>
              If Google AdSense is active, Google and its partners may serve ads and use cookies subject to your regional consent settings. See our <Link href="/cookies" className="text-[var(--color-royal-blue)] underline">Cookie Policy</Link> for details and opt-out options.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="wh-h3">5. Indian DPDP Act &amp; EU GDPR Alignment</h2>
            <p>
              Because Webhurry does not ingest or retain user files or account profiles, we apply data minimization by architecture. Visitors under the Digital Personal Data Protection (DPDP) Act (India) and the General Data Protection Regulation (GDPR, EU/EEA) retain the right to clear local browser storage at any time and manage ad personalization via browser controls or Google Ad Settings.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="wh-h3">6. Contact &amp; Support</h2>
            <p>
              For privacy questions, support queries, or feedback, contact us at{" "}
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
