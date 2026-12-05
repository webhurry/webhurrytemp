import { describe, expect, it } from "vitest";
import { analyzeAiPatterns, splitIntoSentences } from "@/lib/ai-detector";

describe("Zero-API Stylometric AI Content Pattern Detector", () => {
  it("handles empty or very short snippets honestly without crashing", () => {
    const empty = analyzeAiPatterns("   ");
    expect(empty.wordCount).toBe(0);
    expect(empty.verdictLabel).toBe("Insufficient Text");

    const tiny = analyzeAiPatterns("Quick test note here.");
    expect(tiny.confidenceLevel).toBe("low");
    expect(tiny.aiLikelihoodPercent).toBeGreaterThanOrEqual(3);
    expect(tiny.aiLikelihoodPercent).toBeLessThanOrEqual(96);
  });

  it("splits sentences cleanly across decimals and titles", () => {
    const sentences = splitIntoSentences(
      "Dr. Sharma measured 3.14 cm cleanly. Next he uploaded the file!"
    );
    expect(sentences).toHaveLength(2);
    expect(sentences[0]).toContain("Dr. Sharma measured 3.14 cm");
  });

  it("scores heavily patterned LLM prose significantly higher than casual human writing", () => {
    const aiSample = [
      "In today's fast-paced digital landscape, organizations must seamlessly leverage modern tools to foster innovation.",
      "Moreover, navigating the complexities of enterprise documentation plays a pivotal role in long-term operational success.",
      "Furthermore, it is worth noting that a robust framework underscores the importance of consistent communication workflows.",
      "Ultimately, these multifaceted solutions serve as a clear testament to measurable efficiency across teams.",
    ].join(" ");

    const humanSample = [
      "Honestly, I didn't expect the form limit to drop from 50 KB to 20 KB overnight.",
      "Spent twenty minutes cropping my desk out on my phone before getting a decent shot!",
      "Portals change rules without warning.",
      "By the way, zoom in on stamps before submitting — saved me twice last week.",
    ].join(" ");

    const aiResult = analyzeAiPatterns(aiSample);
    const humanResult = analyzeAiPatterns(humanSample);

    expect(aiResult.detectedMarkers.length).toBeGreaterThanOrEqual(4);
    expect(aiResult.aiLikelihoodPercent).toBeGreaterThanOrEqual(65);
    expect(humanResult.aiLikelihoodPercent).toBeLessThan(45);
    expect(aiResult.aiLikelihoodPercent).toBeGreaterThan(humanResult.aiLikelihoodPercent + 25);
  });
});
