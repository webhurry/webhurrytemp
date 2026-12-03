import type { MetadataRoute } from "next";
import { buildCanonicalUrl } from "@/lib/seo/metadata";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/tools/", "/guides/", "/workflow"],
        disallow: ["/api/", "/_next/"],
      },
    ],
    sitemap: buildCanonicalUrl("/sitemap.xml"),
  };
}
