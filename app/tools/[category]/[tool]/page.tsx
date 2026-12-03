import { notFound, permanentRedirect } from "next/navigation";
import { TOOL_REGISTRY, getToolByCategoryAndSlug, getToolHref } from "@/lib/tool-registry";

export function generateStaticParams() {
  return TOOL_REGISTRY.map((tool) => ({
    category: tool.category,
    tool: tool.slug,
  }));
}

export default async function LegacyToolRedirectPage({
  params,
}: {
  params: Promise<{ category: string; tool: string }>;
}) {
  const { category, tool: slug } = await params;
  const tool = getToolByCategoryAndSlug(category, slug);
  if (!tool) notFound();
  permanentRedirect(getToolHref(tool));
}
