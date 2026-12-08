import { describe, expect, it } from "vitest";
import {
  TOOL_REGISTRY,
  getPopularTools,
  getRelatedTools,
  getToolByCategoryAndSlug,
  searchTools,
} from "@/lib/tool-registry";
import { buildCanonicalUrl, buildToolJsonLd, buildToolMetadata, getSiteUrl } from "@/lib/seo/metadata";
import { calculateAspectDimensions, mmToPixels } from "@/lib/processors/image-core";
import { createZipBlob } from "@/lib/processors/zip-core";
import { mapWithConcurrency } from "@/lib/processors/concurrency";

describe("Tool Registry, SEO & Helpers", () => {
  it("contains unique slugs and valid relatedSlugs across all tools", () => {
    const slugs = new Set<string>();
    for (const tool of TOOL_REGISTRY) {
      expect(slugs.has(tool.slug)).toBe(false);
      slugs.add(tool.slug);
      expect(tool.seoTitle.length).toBeGreaterThan(20);
      expect(tool.seoTitle.length).toBeLessThanOrEqual(68);
      expect(tool.seoDescription.length).toBeGreaterThanOrEqual(70);
      expect(tool.seoDescription.length).toBeLessThanOrEqual(158);
      expect(tool.howToSteps.length).toBeGreaterThanOrEqual(3);
      expect(tool.faqs.length).toBeGreaterThanOrEqual(1);
    }

    for (const tool of TOOL_REGISTRY) {
      const related = getRelatedTools(tool, 4);
      expect(related.length).toBeGreaterThanOrEqual(3);
      expect(related.every((r) => r.slug !== tool.slug)).toBe(true);
    }
  });

  it("searches tools and resolves metadata + JSON-LD accurately", () => {
    const hits = searchTools("passport");
    expect(hits.some((t) => t.slug === "passport-photo-resizer")).toBe(true);

    const tool = getToolByCategoryAndSlug("pdf", "merge-pdf");
    expect(tool).toBeDefined();
    if (tool) {
      const meta = buildToolMetadata(tool);
      expect(meta.title).toBe(tool.seoTitle);
      const ld = buildToolJsonLd(tool);
      expect(ld.breadcrumbList["@type"]).toBe("BreadcrumbList");
      expect(ld.softwareApp["@type"]).toBe("SoftwareApplication");
      expect(ld.howTo["@type"]).toBe("HowTo");
      expect(ld.faqPage?.["@type"]).toBe("FAQPage");
    }

    expect(getPopularTools(8).length).toBe(8);
  });

  it("computes pixel dimensions accurately and creates ZIP blobs", async () => {
    expect(mmToPixels(35, 300)).toBe(413);
    expect(mmToPixels(45, 300)).toBe(531);
    expect(calculateAspectDimensions(1000, 500, 400, undefined, true)).toEqual({
      width: 400,
      height: 200,
    });

    const zip = await createZipBlob([
      { filename: "a.txt", data: "hello" },
      { filename: "b.txt", data: "world" },
    ]);
    expect(zip.size).toBeGreaterThan(20);

    const out = await mapWithConcurrency([1, 2, 3, 4, 5], 3, async (n) => n * 10);
    expect(out).toEqual([10, 20, 30, 40, 50]);

    const prevEnv = process.env.NEXT_PUBLIC_SITE_URL;
    try {
      process.env.NEXT_PUBLIC_SITE_URL = "https://webhurry.com";
      expect(getSiteUrl()).toBe("https://www.webhurry.com");
      expect(buildCanonicalUrl("/merge-pdf")).toBe("https://www.webhurry.com/merge-pdf");
    } finally {
      if (prevEnv === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
      else process.env.NEXT_PUBLIC_SITE_URL = prevEnv;
    }
  });
});
