import { getToolByCategoryAndSlug } from "@/lib/tool-registry";
import { TOOL_OG_SIZE, renderToolOpenGraphImage } from "@/lib/seo/tool-og";

export const size = TOOL_OG_SIZE;
export const contentType = "image/png";

export default async function ToolOpenGraphImage({
  params,
}: {
  params: Promise<{ category: string; tool: string }>;
}) {
  const { category, tool: slug } = await params;
  const tool = getToolByCategoryAndSlug(category, slug);
  return renderToolOpenGraphImage(tool);
}
