import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GUIDES, getGuideBySlug } from "@/lib/guides-data";
import { getToolBySlug } from "@/lib/tool-registry";
import { buildCanonicalUrl, buildPageMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Card } from "@/components/ui/Card";
import { ToolCard } from "@/components/tools/ToolCard";
import type { ToolDefinition } from "@/lib/tool-types";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) return {};
  return buildPageMetadata({
    title: `${guide.title} | Webhurry Guides`,
    description: guide.description,
    path: `/guides/${guide.slug}`,
  });
}

export default async function GuideArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) notFound();

  const relatedTools = guide.relatedToolSlugs
    .map((s) => getToolBySlug(s))
    .filter((t): t is ToolDefinition => Boolean(t));

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    dateModified: guide.updatedAt,
    mainEntityOfPage: buildCanonicalUrl(`/guides/${guide.slug}`),
    publisher: {
      "@type": "Organization",
      name: "Webhurry",
    },
  };

  return (
    <div className="bg-[var(--color-bg-light)] py-8 sm:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Guides", href: "/guides" },
            { label: guide.title },
          ]}
        />

        <article>
          <header className="mb-8 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-royal-blue)]">
              {guide.categoryLabel} · {guide.readTimeMinutes} min read · Updated {guide.updatedAt}
            </div>
            <h1 className="wh-h1">{guide.title}</h1>
            <p className="text-base sm:text-lg text-[var(--color-navy)]/80">{guide.description}</p>
          </header>

          <Card padding="lg" className="space-y-8 mb-10">
            {guide.sections.map((section) => (
              <section key={section.heading} className="space-y-3">
                <h2 className="wh-h3">{section.heading}</h2>
                {section.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-base leading-relaxed text-[var(--color-navy)]">
                    {p}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="list-disc space-y-2 pl-6 text-sm sm:text-base text-[var(--color-navy)]">
                    {section.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </Card>
        </article>

        {relatedTools.length > 0 && (
          <section aria-labelledby="guide-tools-heading">
            <h2 id="guide-tools-heading" className="wh-h2 mb-4">
              Tools mentioned in this guide
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {relatedTools.map((tool) => (
                <ToolCard key={tool.slug} tool={tool} compact />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
