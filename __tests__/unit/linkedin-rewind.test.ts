import { describe, expect, it } from "vitest";
import { encodeAnimatedGif } from "@/lib/processors/gif-encoder";
import { buildXlsxBlobFromSheets } from "@/lib/processors/office-convert";
import {
  REWIND_TEMPLATES,
  computeCreatorBadge,
  extractProfileDetailsFromUrl,
  formatCompactNumber,
  parseLinkedInAnalyticsFile,
} from "@/lib/processors/linkedin-rewind";

describe("LinkedIn Rewind & GIF89a Encoder", () => {
  it("encodes valid looping GIF89a binary frames cleanly", async () => {
    const w = 16;
    const h = 16;
    const makeFrame = (r: number, g: number, b: number) => {
      const rgba = new Uint8ClampedArray(w * h * 4);
      for (let i = 0; i < w * h; i++) {
        rgba[i * 4] = r;
        rgba[i * 4 + 1] = g;
        rgba[i * 4 + 2] = b;
        rgba[i * 4 + 3] = 255;
      }
      return rgba;
    };

    const gifBlob = await encodeAnimatedGif(
      [
        { rgba: makeFrame(10, 40, 220), delayCs: 7 },
        { rgba: makeFrame(240, 120, 30), delayCs: 7 },
      ],
      w,
      h
    );

    const bytes = new Uint8Array(await gifBlob.arrayBuffer());
    expect(String.fromCharCode(...bytes.slice(0, 6))).toBe("GIF89a");
    expect(bytes[bytes.length - 1]).toBe(0x3b);
    const ascii = String.fromCharCode(...bytes);
    expect(ascii).toContain("NETSCAPE2.0");
  });

  it("extracts profile names from LinkedIn URLs including Kishan Nishad showcase", () => {
    const owner = extractProfileDetailsFromUrl("https://www.linkedin.com/in/kishannishad");
    expect(owner.validUrl).toBe("https://www.linkedin.com/in/kishannishad");
    expect(owner.suggestedName).toBe("Kishan Nishad");

    const custom = extractProfileDetailsFromUrl("linkedin.com/in/priya-sharma-2026/");
    expect(custom.validUrl).toBe("https://www.linkedin.com/in/priya-sharma-2026");
    expect(custom.suggestedName).toBe("Priya Sharma");

    expect(formatCompactNumber(1_450_000)).toBe("1.5M");
    expect(formatCompactNumber(12_400)).toBe("12.4K");
    expect(computeCreatorBadge(1_400_000, 12_400)).toBe("TOP 1% VIRAL VOICE");
  });

  it("parses LinkedIn AggregateAnalytics XLSX sheets and filters 2026 vs all dates", async () => {
    const xlsxBlob = await buildXlsxBlobFromSheets([
      {
        name: "ENGAGEMENT",
        rows: [
          ["Date", "Impressions", "Engagements"],
          ["2025-12-20", "10000", "400"],
          ["2026-03-10", "50000", "1800"],
          ["2026-10-18", "150000", "5200"],
        ],
      },
      {
        name: "FOLLOWERS",
        rows: [
          ["Total followers on Dec 23, 2026:", "14,250"],
          [],
          ["Date", "New followers"],
          ["2025-12-20", "100"],
          ["2026-10-18", "2400"],
        ],
      },
      {
        name: "TOP POSTS",
        rows: [
          ["Maximum of 50 posts available to include in this list"],
          [],
          ["Post URL", "Post Publish Date", "Engagements", "", "Post URL", "Post Publish Date", "Impressions"],
          ["https://linkedin.com/feed/update/1", "10/18/2026", "900", "", "https://linkedin.com/feed/update/1", "10/18/2026", "92000"],
          ["https://linkedin.com/feed/update/2", "03/10/2026", "500", "", "https://linkedin.com/feed/update/2", "03/10/2026", "41000"],
        ],
      },
    ]);

    const file = new File([await xlsxBlob.arrayBuffer()], "AggregateAnalytics_2026.xlsx", {
      type: xlsxBlob.type,
    });

    const only2026 = await parseLinkedInAnalyticsFile(file, "2026");
    expect(only2026.metrics.impressions.numericValue).toBe(200000);
    expect(only2026.metrics.engagements.numericValue).toBe(7000);
    expect(only2026.metrics.newFollowers.numericValue).toBe(2400);
    expect(only2026.metrics.topPostViews.numericValue).toBe(92000);
    expect(only2026.metrics.postsPublished.numericValue).toBe(2);
    expect(only2026.metrics.peakPeriod.value).toBe("OCT");

    const allDates = await parseLinkedInAnalyticsFile(file, "all");
    expect(allDates.metrics.impressions.numericValue).toBe(210000);
    expect(allDates.metrics.newFollowers.numericValue).toBe(2500);
    expect(REWIND_TEMPLATES.map((t) => t.id)).toEqual([
      "cosmic-bento",
      "swiss-editorial",
      "warm-aura",
      "espresso-zine",
      "topographic-craft",
      "noir-monolith",
      "golden-navy",
    ]);
  });
});
