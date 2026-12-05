import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = buildPageMetadata({
  title: "Cookie Policy — Local Storage, Analytics & AdSense | Webhurry",
  description:
    "Simple summary of saved preferences, optional website analytics, and advertising cookies on Webhurry.",
  path: "/cookies",
});

export default function CookiePolicyPage() {
  return (
    <div className="bg-[var(--color-bg-light)] py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Cookie Policy" }]} />
        <h1 className="wh-h1 mb-3">Cookie Policy</h1>
        <p className="mb-8 text-sm text-[var(--color-navy)]/80">
          Effective Date: December 2, 2026
        </p>

        <Card padding="lg" className="space-y-6 text-sm sm:text-base leading-relaxed text-[var(--color-navy)]">
          <section className="space-y-2">
            <h2 className="wh-h3">1. Strictly Necessary Browser Storage</h2>
            <p>
              Webhurry does not use login or session cookies because no account is needed. We use your browser&apos;s local storage only to remember your language (English or Hindi) and recently used tool shortcuts on your own device.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="wh-h3">2. Analytics Cookies (When Enabled)</h2>
            <p>
              If website analytics are enabled on a site deployment, measurement cookies may help us understand general visitor counts and popular tools. No filenames or document contents are ever sent or tracked.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="wh-h3">3. Advertising Cookies (Google AdSense)</h2>
            <p>
              When Google AdSense is active, Google uses cookies to serve relevant ads and measure ad performance. Users in the EEA/UK/India can manage personalized ad preferences through Google&apos;s Ad Settings or block third-party cookies in their browser settings without losing access to any Webhurry document tool.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="wh-h3">4. Support &amp; Queries</h2>
            <p>
              Questions about preferences or cookies? Write to us at{" "}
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
