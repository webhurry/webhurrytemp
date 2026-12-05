export interface AiSignalBreakdown {
  sentenceUniformity: number;
  phraseFootprint: number;
  repetitionAndDiversity: number;
  structuralSymmetry: number;
  humanVoiceOffset: number;
}

export interface AnalyzedSentence {
  text: string;
  wordCount: number;
  risk: "high" | "medium" | "low";
  reasons: string[];
}

export interface AiAnalysisResult {
  wordCount: number;
  sentenceCount: number;
  aiLikelihoodPercent: number;
  humanLikelihoodPercent: number;
  verdictLabel:
    | "High AI-Style Patterns"
    | "Mixed / Partially AI-Patterned"
    | "Likely Human-Written"
    | "Insufficient Text";
  confidenceLevel: "low" | "moderate" | "standard";
  confidenceNote: string;
  signals: AiSignalBreakdown;
  detectedMarkers: string[];
  sentences: AnalyzedSentence[];
}

interface WeightedMarker {
  pattern: RegExp;
  label: string;
  weight: number;
}

const AI_PHRASE_MARKERS: WeightedMarker[] = [
  { pattern: /\bdelve(?:s|d|ing)?\s+into\b/i, label: "delve into", weight: 14 },
  { pattern: /\bin conclusion\b/i, label: "in conclusion", weight: 8 },
  { pattern: /\bit is worth noting\b/i, label: "it is worth noting", weight: 12 },
  { pattern: /\bit['’]s important to (?:note|remember)\b/i, label: "important to note/remember", weight: 12 },
  { pattern: /\bin today['’]s (?:fast[- ]paced|digital|modern)\s+(?:world|landscape|era)\b/i, label: "fast-paced landscape/world", weight: 16 },
  { pattern: /\bnavigat(?:e|ing)\s+the\s+complexities\b/i, label: "navigating complexities", weight: 15 },
  { pattern: /\bever[- ]evolving\s+landscape\b/i, label: "ever-evolving landscape", weight: 15 },
  { pattern: /\bplays?\s+a\s+(?:crucial|pivotal|vital)\s+role\b/i, label: "plays a crucial/pivotal role", weight: 12 },
  { pattern: /\bunderscor(?:e|es|ing)\s+the\s+importance\b/i, label: "underscores the importance", weight: 13 },
  { pattern: /\btestament\s+to\b/i, label: "testament to", weight: 10 },
  { pattern: /\bmultifaceted\b/i, label: "multifaceted", weight: 11 },
  { pattern: /\btapestry\b/i, label: "tapestry", weight: 12 },
  { pattern: /\bseamlessly\b/i, label: "seamlessly", weight: 9 },
  { pattern: /\bcomprehensive\s+(?:overview|guide|understanding|approach)\b/i, label: "comprehensive overview/approach", weight: 10 },
  { pattern: /\bfoster(?:s|ing)?\s+(?:innovation|collaboration|growth)\b/i, label: "foster innovation/growth", weight: 12 },
  { pattern: /\brobust\s+framework\b/i, label: "robust framework", weight: 12 },
  { pattern: /\bleverag(?:e|es|ing)\b/i, label: "leverage", weight: 6 },
  { pattern: /\bfurthermore\b/i, label: "furthermore", weight: 7 },
  { pattern: /\bmoreover\b/i, label: "moreover", weight: 7 },
  { pattern: /\badditionally\b/i, label: "additionally", weight: 6 },
  { pattern: /\bnot only\b[\s\S]{1,60}\bbut also\b/i, label: "not only ... but also", weight: 8 },
  { pattern: /\bon the other hand\b/i, label: "on the other hand", weight: 6 },
  { pattern: /\bultimately\b/i, label: "ultimately", weight: 5 },
  { pattern: /\bto summarize\b|\bin summary\b/i, label: "in summary / to summarize", weight: 8 },
];

const HUMAN_CONTRACTION_RE =
  /\b(?:i['’]m|i['’]ve|i['’]d|i['’]ll|we['’]re|you['’]re|they['’]re|don['’]t|didn['’]t|doesn['’]t|can['’]t|won['’]t|isn['’]t|aren['’]t|wasn['’]t|weren['’]t|it['’]s|that['’]s|there['’]s|haven['’]t|hasn['’]t|couldn['’]t|wouldn['’]t|shouldn['’]t)\b/gi;

const INFORMAL_HUMAN_RE =
  /\b(?:honestly|actually|literally|basically|weirdly|kinda|sorta|gonna|wanna|stuff|thing|pretty much|by the way|btw|haha|lol|oops|yep|nope)\b/gi;

function clamp(num: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, num));
}

function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}'’-]+/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Splits prose and line breaks into sentences cleanly without breaking common abbreviations or decimals.
 */
export function splitIntoSentences(text: string): string[] {
  const masked = text
    .replace(/\r\n/g, "\n")
    .replace(/(\d)\.(\d)/g, "$1<DOT>$2")
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|vs|etc|e\.g|i\.e)\./gi, "$1<DOT>");

  const roughParts = masked.split(/(?<=[.!?])\s+|\n{1,}/);
  const sentences: string[] = [];

  for (const part of roughParts) {
    const restored = part.replace(/<DOT>/g, ".").replace(/\s+/g, " ").trim();
    if (tokenizeWords(restored).length >= 2) {
      sentences.push(restored);
    }
  }
  return sentences;
}

/**
 * Runs a fast, deterministic, zero-API stylometric pattern evaluation across text, PDF, or OCR output.
 */
export function analyzeAiPatterns(rawText: string): AiAnalysisResult {
  const cleaned = rawText.trim();
  const allWords = tokenizeWords(cleaned);
  const wordCount = allWords.length;

  if (wordCount === 0) {
    return {
      wordCount: 0,
      sentenceCount: 0,
      aiLikelihoodPercent: 0,
      humanLikelihoodPercent: 100,
      verdictLabel: "Insufficient Text",
      confidenceLevel: "low",
      confidenceNote: "Enter text or upload a PDF or image to analyze writing patterns.",
      signals: {
        sentenceUniformity: 0,
        phraseFootprint: 0,
        repetitionAndDiversity: 0,
        structuralSymmetry: 0,
        humanVoiceOffset: 0,
      },
      detectedMarkers: [],
      sentences: [],
    };
  }

  const sentences = splitIntoSentences(cleaned);
  const sentenceCount = Math.max(1, sentences.length);

  // 1. Sentence length uniformity (inverse of Burstiness)
  const lengths = sentences.map((s) => tokenizeWords(s).length);
  const meanLen =
    lengths.reduce((sum, n) => sum + n, 0) / Math.max(1, lengths.length);
  const variance =
    lengths.reduce((sum, n) => sum + (n - meanLen) ** 2, 0) / Math.max(1, lengths.length);
  const stdDev = Math.sqrt(variance);
  const cv = meanLen > 0 ? stdDev / meanLen : 0;

  let sentenceUniformity = 35;
  if (sentences.length >= 3) {
    // Low burstiness (CV ~0.12-0.30) points toward AI; high burstiness (CV >= 0.50) points human.
    sentenceUniformity = clamp(Math.round(((0.56 - cv) / 0.42) * 100), 8, 95);
    if (meanLen >= 14 && meanLen <= 24 && cv < 0.35) {
      sentenceUniformity = clamp(sentenceUniformity + 10, 0, 96);
    }
  } else {
    sentenceUniformity = meanLen >= 15 && meanLen <= 23 ? 52 : 30;
  }

  // 2. AI Phrase & Discourse Marker Footprint
  let markerWeightSum = 0;
  const detectedMarkers: string[] = [];

  for (const item of AI_PHRASE_MARKERS) {
    const matches = cleaned.match(new RegExp(item.pattern.source, "gi"));
    if (matches && matches.length > 0) {
      detectedMarkers.push(item.label);
      markerWeightSum += item.weight * Math.min(3, matches.length);
    }
  }

  // Normalize marker weight against text length (~per 150 words)
  const scaleFactor = Math.max(0.75, wordCount / 150);
  const phraseFootprint = clamp(Math.round((markerWeightSum / scaleFactor) * 2.1), 0, 98);

  // 3. Lexical Diversity & Opener / Trigram Repetition
  const uniqueWords = new Set(allWords);
  // Segment-safe root type-token ratio stays stable across differing lengths
  const rootTtr = uniqueWords.size / Math.sqrt(wordCount);
  let diversityRisk = clamp(Math.round(((7.6 - rootTtr) / 3.4) * 65), 10, 72);

  // Repeated sentence openers ("Additionally,", "Moreover,", "This ...")
  const openers = sentences.map((s) => tokenizeWords(s).slice(0, 2).join(" "));
  const openerCounts = new Map<string, number>();
  for (const op of openers) {
    if (!op) continue;
    openerCounts.set(op, (openerCounts.get(op) ?? 0) + 1);
  }
  const repeatedOpeners = [...openerCounts.values()].filter((c) => c >= 2).length;

  // Repeated 3-grams
  const trigramCounts = new Map<string, number>();
  for (let i = 0; i <= allWords.length - 3; i++) {
    const tri = `${allWords[i]} ${allWords[i + 1]} ${allWords[i + 2]}`;
    trigramCounts.set(tri, (trigramCounts.get(tri) ?? 0) + 1);
  }
  const repeatedTrigrams = [...trigramCounts.values()].filter((c) => c >= 3).length;

  if (wordCount < 60) diversityRisk = Math.min(diversityRisk, 45);
  const repetitionAndDiversity = clamp(
    diversityRisk + repeatedOpeners * 9 + repeatedTrigrams * 8,
    8,
    95
  );

  // 4. Structural Symmetry (colon headers, em-dashes, balanced paragraph structure)
  const bulletLines = cleaned.match(/(?:^|\n)\s*(?:[-*•]|\d+[.)])\s+[^\n]+/g)?.length ?? 0;
  const colonHeadings = cleaned.match(/(?:^|\n)\s*[\p{L}\p{N} ]{3,40}:/gu)?.length ?? 0;
  const emDashes = (cleaned.match(/—|--/g) ?? []).length;
  const paragraphs = cleaned
    .split(/\n{2,}/)
    .map((p) => tokenizeWords(p).length)
    .filter((n) => n >= 10);

  let paraUniformityBonus = 0;
  if (paragraphs.length >= 3) {
    const pMean = paragraphs.reduce((a, b) => a + b, 0) / paragraphs.length;
    const pSd = Math.sqrt(
      paragraphs.reduce((s, n) => s + (n - pMean) ** 2, 0) / paragraphs.length
    );
    const pCv = pMean > 0 ? pSd / pMean : 1;
    if (pCv < 0.28) paraUniformityBonus = 22;
    else if (pCv < 0.4) paraUniformityBonus = 12;
  }

  const structuralSymmetry = clamp(
    Math.round(
      Math.min(35, bulletLines * 6) +
        Math.min(24, colonHeadings * 8) +
        Math.min(18, emDashes * 6) +
        paraUniformityBonus
    ),
    5,
    95
  );

  // 5. Authentic Human Offset (contractions, informal tokens, short expressive reactions, specific personal voice)
  const contractionHits = (cleaned.match(HUMAN_CONTRACTION_RE) ?? []).length;
  const informalHits = (cleaned.match(INFORMAL_HUMAN_RE) ?? []).length;
  const shortPunchyCount = lengths.filter((len) => len >= 2 && len <= 6).length;
  const punctuationVariety =
    ((cleaned.match(/\?/g) ?? []).length > 0 ? 5 : 0) +
    ((cleaned.match(/!/g) ?? []).length > 0 ? 5 : 0) +
    ((cleaned.match(/\([^)]{3,40}\)/g) ?? []).length > 0 ? 5 : 0);

  const contractionRate = (contractionHits / Math.max(1, wordCount)) * 100;
  const humanVoiceOffset = clamp(
    Math.round(
      Math.min(34, contractionRate * 9) +
        Math.min(28, informalHits * 9) +
        Math.min(18, shortPunchyCount * 6) +
        punctuationVariety
    ),
    0,
    75
  );

  // Weighted aggregate score
  const markerClusterBonus =
    detectedMarkers.length >= 3 ? Math.min(22, detectedMarkers.length * 3.5) : 0;
  const rawComposite =
    phraseFootprint * 0.44 +
    sentenceUniformity * 0.30 +
    repetitionAndDiversity * 0.16 +
    structuralSymmetry * 0.10 +
    markerClusterBonus -
    humanVoiceOffset * 0.42;

  // Dampen extremes only on tiny snippets (<35 words) so full paragraphs score accurately
  const damped =
    wordCount < 35
      ? Math.round(rawComposite * 0.65 + 32 * 0.35)
      : Math.round(rawComposite);

  const aiLikelihoodPercent = clamp(damped, 3, 96);
  const humanLikelihoodPercent = 100 - aiLikelihoodPercent;

  // Per-sentence analysis
  const analyzedSentences: AnalyzedSentence[] = sentences.map((sentenceText) => {
    const sWords = tokenizeWords(sentenceText).length;
    const reasons: string[] = [];
    let sScore = 0;

    for (const marker of AI_PHRASE_MARKERS) {
      if (marker.pattern.test(sentenceText)) {
        sScore += marker.weight * 2.2;
        reasons.push(`AI phrasing ("${marker.label}")`);
      }
    }

    if (sentences.length >= 3 && sWords >= 14 && sWords <= 24 && Math.abs(sWords - meanLen) <= 3.5) {
      sScore += 18;
      reasons.push(`Uniform ${sWords}-word rhythm`);
    }

    if (/[—:]/.test(sentenceText) && sWords >= 12) {
      sScore += 10;
      reasons.push("Symmetric colon/em-dash structure");
    }

    if (HUMAN_CONTRACTION_RE.test(sentenceText) || INFORMAL_HUMAN_RE.test(sentenceText)) {
      sScore -= 20;
      if (reasons.length === 0) reasons.push("Natural conversational voice");
    }
    HUMAN_CONTRACTION_RE.lastIndex = 0;
    INFORMAL_HUMAN_RE.lastIndex = 0;

    if (sWords <= 7 && sScore <= 10) {
      sScore -= 12;
      if (reasons.length === 0) reasons.push("Short natural sentence variation");
    }

    let risk: AnalyzedSentence["risk"] = "low";
    if (sScore >= 32 || (sScore >= 22 && aiLikelihoodPercent >= 62)) {
      risk = "high";
    } else if (sScore >= 16 || (aiLikelihoodPercent >= 65 && reasons.length > 0)) {
      risk = "medium";
    }

    if (reasons.length === 0) {
      reasons.push(risk === "low" ? "Natural variation" : "Moderate pattern match");
    }

    return {
      text: sentenceText,
      wordCount: sWords,
      risk,
      reasons,
    };
  });

  let confidenceLevel: AiAnalysisResult["confidenceLevel"] = "standard";
  let confidenceNote = "Good text length for multi-signal style analysis.";
  if (wordCount < 40) {
    confidenceLevel = "low";
    confidenceNote =
      "Very short snippet (<40 words) — add 80+ words for reliable style pattern accuracy.";
  } else if (wordCount < 100) {
    confidenceLevel = "moderate";
    confidenceNote =
      "Medium sample (40–99 words) — longer writing gives more stable style signals.";
  }

  let verdictLabel: AiAnalysisResult["verdictLabel"] = "Likely Human-Written";
  if (aiLikelihoodPercent >= 68) verdictLabel = "High AI-Style Patterns";
  else if (aiLikelihoodPercent >= 42) verdictLabel = "Mixed / Partially AI-Patterned";

  return {
    wordCount,
    sentenceCount,
    aiLikelihoodPercent,
    humanLikelihoodPercent,
    verdictLabel,
    confidenceLevel,
    confidenceNote,
    signals: {
      sentenceUniformity,
      phraseFootprint,
      repetitionAndDiversity,
      structuralSymmetry,
      humanVoiceOffset,
    },
    detectedMarkers,
    sentences: analyzedSentences,
  };
}
