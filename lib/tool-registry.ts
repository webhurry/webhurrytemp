import type { ToolCategoryId, ToolCategoryMeta, ToolDefinition } from "@/lib/tool-types";
import { PDF_TOOLS } from "./registry/pdf-tools";
import { CONVERT_TOOLS } from "./registry/convert-tools";
import { IMAGE_TOOLS } from "./registry/image-tools";
import { INDIAN_TOOLS } from "./registry/indian-tools";

export type { ToolCategoryId, ToolCategoryMeta, ToolDefinition, ToolFaq, ToolInteractionMode } from "@/lib/tool-types";

export const CATEGORIES: Record<ToolCategoryId, ToolCategoryMeta> = {
  pdf: {
    id: "pdf",
    name: "PDF Tools",
    nameHi: "PDF टूल्स",
    description: "Merge, split, compress, rotate, organize, protect, redact, and inspect PDFs privately in your browser.",
    href: "/#category-pdf",
  },
  convert: {
    id: "convert",
    name: "PDF Conversion",
    nameHi: "PDF कन्वर्ज़न",
    description: "Convert PDFs to JPG, PNG, WebP, Text, or HTML — and convert images or text into clean PDFs.",
    href: "/#category-convert",
  },
  image: {
    id: "image",
    name: "Image Tools",
    nameHi: "इमेज टूल्स",
    description: "Compress, resize, crop, and convert JPG, PNG, WebP, and HEIC images with zero uploads.",
    href: "/#category-image",
  },
  "indian-docs": {
    id: "indian-docs",
    name: "Indian Document Utilities",
    nameHi: "भारतीय दस्तावेज़ उपयोगिताएँ",
    description: "Passport/PAN/exam photo & signature resizers, exact KB reducers, certificate bundlers, and Hindi OCR.",
    href: "/#category-indian-docs",
  },
};

export const CATEGORY_ORDER: ToolCategoryId[] = ["pdf", "convert", "image", "indian-docs"];

export const TOOL_REGISTRY: ToolDefinition[] = [
  ...PDF_TOOLS,
  ...CONVERT_TOOLS,
  ...IMAGE_TOOLS,
  ...INDIAN_TOOLS,
];

export function getToolByCategoryAndSlug(category: string, slug: string): ToolDefinition | undefined {
  return TOOL_REGISTRY.find((t) => t.category === category && t.slug === slug);
}

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOL_REGISTRY.find((t) => t.slug === slug);
}

const SLUG_ALIASES: Record<string, string> = {
  linkedin: "linkedin-rewind",
  "linkedin-recap": "linkedin-rewind",
  "linkedin-wrapped": "linkedin-rewind",
  "linkedin-rewind-2026": "linkedin-rewind",
};

/**
 * Resolves standard dashed slugs (`/merge-pdf`), underscore variants (`/merge_pdf`), and clean viral aliases.
 */
export function resolveToolSlug(slug: string): ToolDefinition | undefined {
  const normalized = slug.trim().toLowerCase().replaceAll("_", "-");
  const aliased = SLUG_ALIASES[normalized];
  return getToolBySlug(slug) ?? getToolBySlug(normalized) ?? (aliased ? getToolBySlug(aliased) : undefined);
}

export function getToolHref(tool: Pick<ToolDefinition, "category" | "slug">): string {
  return `/${tool.slug}`;
}

export function getToolsByCategory(category: ToolCategoryId): ToolDefinition[] {
  return TOOL_REGISTRY.filter((t) => t.category === category);
}

export function getPopularTools(limit = 10): ToolDefinition[] {
  return TOOL_REGISTRY.filter((t) => typeof t.popularRank === "number")
    .sort((a, b) => (a.popularRank ?? 999) - (b.popularRank ?? 999))
    .slice(0, limit);
}

export function getRelatedTools(tool: ToolDefinition, limit = 4): ToolDefinition[] {
  const bySlug = tool.relatedSlugs
    .map((slug) => getToolBySlug(slug))
    .filter((item): item is ToolDefinition => Boolean(item && item.slug !== tool.slug));
  if (bySlug.length >= limit) return bySlug.slice(0, limit);

  const sameCat = TOOL_REGISTRY.filter(
    (item) => item.category === tool.category && item.slug !== tool.slug && !bySlug.some((b) => b.slug === item.slug)
  );
  return [...bySlug, ...sameCat].slice(0, limit);
}

export function searchTools(query: string): ToolDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return TOOL_REGISTRY.filter((tool) => {
    const haystack = [
      tool.name,
      tool.nameHi,
      tool.shortDescription,
      tool.slug,
      ...tool.keywords,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}
