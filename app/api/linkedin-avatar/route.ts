import { NextRequest, NextResponse } from "next/server";
import { extractProfileDetailsFromUrl } from "@/lib/processors/linkedin-rewind";

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function isAllowedLinkedInMediaUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return host === "media.licdn.com" || host.endsWith(".licdn.com");
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const urlParam = req.nextUrl.searchParams.get("url") ?? "";
  const parsed = extractProfileDetailsFromUrl(urlParam);

  if (!parsed.validUrl || !parsed.slug) {
    return NextResponse.json(
      { ok: false, reason: "Enter a valid LinkedIn profile URL (e.g. https://www.linkedin.com/in/your-name)." },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(parsed.validUrl, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(5500),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
        "Accept-Language": "en-US,en;q=0.9",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    if (!res.ok) {
      return NextResponse.json(
        {
          ok: false,
          blocked: true,
          suggestedName: parsed.suggestedName,
          reason:
            "LinkedIn blocked automated profile photo lookup right now — upload or paste (Ctrl+V / Cmd+V) your photo below in 1 click.",
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const html = await res.text();
    const titleMatch = /<title[^>]*>([^<]+)<\/title>/i.exec(html);
    let displayName = parsed.suggestedName;
    if (titleMatch?.[1]) {
      const cleanedTitle = decodeHtmlEntities(titleMatch[1])
        .replace(/\s*[|\-–]\s*LinkedIn.*$/i, "")
        .trim();
      if (
        cleanedTitle &&
        cleanedTitle.length >= 2 &&
        cleanedTitle.length <= 60 &&
        !/sign in|join|authwall|security verification/i.test(cleanedTitle)
      ) {
        displayName = cleanedTitle;
      }
    }

    const ogImgMatch =
      /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html) ??
      /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i.exec(html);
    const rawImgUrl = ogImgMatch?.[1] ? decodeHtmlEntities(ogImgMatch[1]) : "";

    // Ignore generic LinkedIn silhouette/logo placeholder URLs
    const looksLikeDefaultLogo =
      !rawImgUrl ||
      /static\.licdn\.com\/aero-v1\/sc\/h\/|ghost-person|linkedin-bug/i.test(rawImgUrl);

    if (looksLikeDefaultLogo || !isAllowedLinkedInMediaUrl(rawImgUrl)) {
      return NextResponse.json(
        {
          ok: false,
          blocked: true,
          suggestedName: displayName,
          reason:
            "Public profile photo wasn't exposed by LinkedIn — upload or paste (Ctrl+V / Cmd+V) your headshot below.",
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const imgRes = await fetch(rawImgUrl, {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: "image/*" },
    });

    if (!imgRes.ok) {
      return NextResponse.json(
        {
          ok: false,
          suggestedName: displayName,
          reason: "Profile image expired — upload or paste (Ctrl+V / Cmd+V) your photo below.",
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const contentType = imgRes.headers.get("content-type") || "image/jpeg";
    const buf = Buffer.from(await imgRes.arrayBuffer());
    const dataUrl = `data:${contentType};base64,${buf.toString("base64")}`;

    return NextResponse.json(
      {
        ok: true,
        suggestedName: displayName,
        imageDataUrl: dataUrl,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        blocked: true,
        suggestedName: parsed.suggestedName,
        reason:
          "Could not reach LinkedIn profile photo cleanly — upload or paste (Ctrl+V / Cmd+V) your photo right below.",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
