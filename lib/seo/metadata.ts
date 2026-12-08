import type { Metadata } from "next";
import type { ToolDefinition } from "@/lib/tool-types";
import { CATEGORIES, getToolHref } from "@/lib/tool-registry";

export const SITE_NAME = "Webhurry";
export const SITE_TAGLINE =
  "India's fastest free, private PDF, AI background remover, A4 passport photo sheet, EMI calculator, OCR, and exam document tools — right on your device.";

export function getSiteUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (envUrl && !/^https?:\/\/webhurry\.com$/i.test(envUrl)) {
    return envUrl;
  }
  // Live production domain serves HTTP 200 on https://www.webhurry.com (apex webhurry.com 308-redirects to www)
  return "https://www.webhurry.com";
}

export function buildCanonicalUrl(path: string): string {
  const base = getSiteUrl();
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalized}`;
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords,
  ogImagePath = "/opengraph-image",
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  ogImagePath?: string;
}): Metadata {
  const canonical = buildCanonicalUrl(path);
  const ogImage = buildCanonicalUrl(ogImagePath);

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical,
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      url: canonical,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${title} — ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export function buildToolMetadata(tool: ToolDefinition): Metadata {
  return buildPageMetadata({
    title: tool.seoTitle,
    description: tool.seoDescription,
    path: getToolHref(tool),
    keywords: tool.keywords,
    ogImagePath: `${getToolHref(tool)}/opengraph-image`,
  });
}

export function buildToolJsonLd(tool: ToolDefinition) {
  const url = buildCanonicalUrl(getToolHref(tool));
  const categoryName = CATEGORIES[tool.category].name;

  const breadcrumbList = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: buildCanonicalUrl("/"),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: categoryName,
        item: buildCanonicalUrl(`/#category-${tool.category}`),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: tool.name,
        item: url,
      },
    ],
  };

  const softwareApp = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: `${tool.name} — ${SITE_NAME}`,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any (Web Browser)",
    url,
    description: tool.seoDescription,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  const howTo = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: `How to use ${tool.name}`,
    description: tool.shortDescription,
    step: tool.howToSteps.map((text, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: `Step ${index + 1}`,
      text,
    })),
  };

  const faqPage =
    tool.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: tool.faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer,
            },
          })),
        }
      : null;

  return { breadcrumbList, softwareApp, howTo, faqPage };
}
