import { resolveToolSlug } from "@/lib/tool-registry";
import { TOOL_OG_SIZE, renderToolOpenGraphImage } from "@/lib/seo/tool-og";

export const size = TOOL_OG_SIZE;
export const contentType = "image/png";

export default async function DirectToolOpenGraphImage({
  params,
}: {
  params: Promise<{ tool: string }>;
}) {
  const { tool: slug } = await params;
  const tool = resolveToolSlug(slug);
  return renderToolOpenGraphImage(tool);
}
