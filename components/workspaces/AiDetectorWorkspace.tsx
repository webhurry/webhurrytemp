"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  FileText,
  Image as ImageIcon,
  Info,
  RotateCcw,
  Sparkles,
  Type,
} from "lucide-react";
import type { ToolDefinition } from "@/lib/tool-types";
import { analyzeAiPatterns, type AnalyzedSentence } from "@/lib/ai-detector";
import { validateUploadedFile } from "@/lib/processors/validation";
import { extractPdfTextPages, renderPdfPagesForOcr } from "@/lib/processors/pdf-render";
import { runOcrBatchOnImages, runOcrOnImageSource } from "@/lib/processors/ocr-core";
import { UploadDropzone } from "@/components/tools/UploadDropzone";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { cn } from "@/lib/utils";

type DetectorTab = "text" | "pdf" | "image";

const SAMPLE_AI_TEXT =
  "In today's fast-paced digital landscape, organizations must seamlessly leverage automation to foster innovation. Moreover, navigating the complexities of modern workflows plays a crucial role in long-term efficiency. Furthermore, it is worth noting that a robust framework underscores the importance of consistent communication. Ultimately, these multifaceted strategies serve as a testament to measurable productivity gains across diverse teams.";

const SAMPLE_HUMAN_TEXT =
  "Honestly, I didn't expect the upload limit to drop from 50 KB to 20 KB overnight. I spent twenty minutes cropping the desk background out of my photo on my phone before finally getting a clean portrait. Sometimes portals change specs without telling anyone! By the way, zooming in on small stamps before submitting always saves me from blurry rejects.";

function getSentenceHighlightClass(risk: AnalyzedSentence["risk"]): string {
  if (risk === "high") {
    return "border-b-2 border-[#EF4444]/60 bg-[#FEF2F2] text-[var(--color-navy)]";
  }
  if (risk === "medium") {
    return "border-b-2 border-[#F59E0B]/60 bg-[#FFFBEB] text-[var(--color-navy)]";
  }
  return "bg-[var(--color-bg-light)]/50 text-[var(--color-navy)]";
}

function SignalBar({ label, value, tone = "blue" }: { label: string; value: number; tone?: "blue" | "green" }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="text-[var(--color-navy)]">{label}</span>
        <span className="tabular-nums text-[var(--color-text-muted)]">{value}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-border-soft)]">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300",
            tone === "green"
              ? "bg-[var(--color-success)]"
              : value >= 65
              ? "bg-[#EF4444]"
              : value >= 40
              ? "bg-[#F59E0B]"
              : "bg-[var(--color-electric-blue)]"
          )}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export function AiDetectorWorkspace({ tool }: { tool: ToolDefinition }) {
  const [activeTab, setActiveTab] = useState<DetectorTab>("text");
  const [textInput, setTextInput] = useState("");
  const [analyzedText, setAnalyzedText] = useState("");
  const [sourceInfo, setSourceInfo] = useState<string | null>(null);

  const [isBusy, setIsBusy] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const result = useMemo(() => analyzeAiPatterns(analyzedText), [analyzedText]);

  const handleAnalyzeTextClick = () => {
    setErrorMsg(null);
    if (!textInput.trim()) {
      setErrorMsg("Please enter or paste some text to analyze.");
      return;
    }
    setSourceInfo("Pasted text");
    setAnalyzedText(textInput.trim());
  };

  const handlePdfUpload = async (files: File[]) => {
    const file = files[0];
    if (!file) return;

    setErrorMsg(null);
    setIsBusy(true);
    setProgressPct(10);
    setProgressText("Validating PDF...");

    try {
      const check = await validateUploadedFile(file, [".pdf"], 60);
      if (!check.valid) {
        setErrorMsg(check.error || "Invalid PDF file.");
        return;
      }

      const buf = new Uint8Array(await file.arrayBuffer());
      setProgressPct(25);
      setProgressText("Extracting text from PDF pages...");

      const extracted = await extractPdfTextPages(buf, (pct) => {
        setProgressPct(25 + Math.round(pct * 0.25));
      });
      let combinedText = extracted.pages
        .map((p) => p.trim())
        .filter(Boolean)
        .join("\n\n");
      let methodNote = `${file.name} (${extracted.pages.length} page${extracted.pages.length === 1 ? "" : "s"}, digital text)`;

      // Automatic local OCR fallback only when PDF has essentially no selectable text
      if (extracted.totalCharacters < 15) {
        setProgressPct(55);
        setProgressText("Scanned PDF detected — rendering pages for local OCR (first 6 pages)...");
        const pageImages = await renderPdfPagesForOcr(buf, 6);
        const ocr = await runOcrBatchOnImages(pageImages, "eng", (status, pct) => {
          setProgressText(status);
          setProgressPct(65 + Math.round(pct * 0.35));
        });
        combinedText = ocr.pages
          .map((p) => p.text.trim())
          .filter(Boolean)
          .join("\n\n");
        methodNote = `${file.name} (${ocr.pages.length} page${ocr.pages.length === 1 ? "" : "s"} via local OCR)`;
      }

      if (!combinedText.trim()) {
        setErrorMsg("No readable text could be extracted from that PDF.");
        return;
      }

      setProgressPct(100);
      setTextInput(combinedText);
      setAnalyzedText(combinedText);
      setSourceInfo(methodNote);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to read PDF text on this device."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleImageUpload = async (files: File[]) => {
    const file = files[0];
    if (!file) return;

    setErrorMsg(null);
    setIsBusy(true);
    setProgressPct(15);
    setProgressText("Validating image...");

    try {
      const check = await validateUploadedFile(file, [".jpg", ".jpeg", ".png", ".webp"], 30);
      if (!check.valid) {
        setErrorMsg(check.error || "Unsupported image format.");
        return;
      }

      const ocr = await runOcrOnImageSource(file, "eng", (status, pct) => {
        setProgressText(status);
        setProgressPct(Math.max(15, pct));
      });

      if (!ocr.text.trim()) {
        setErrorMsg("No readable text found inside that image. Try a clearer screenshot or crop tighter.");
        return;
      }

      setTextInput(ocr.text);
      setAnalyzedText(ocr.text);
      setSourceInfo(`${file.name} (OCR confidence: ${ocr.confidence}%)`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to run OCR on that image."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleReset = () => {
    setTextInput("");
    setAnalyzedText("");
    setSourceInfo(null);
    setErrorMsg(null);
    setProgressPct(0);
    setProgressText("");
  };

  return (
    <div className="space-y-6" data-tool-slug={tool.slug}>
      {/* Honest Disclaimer Notice */}
      <div className="flex items-start gap-2.5 rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-3 text-xs text-[var(--color-navy)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-royal-blue)]" aria-hidden="true" />
        <p className="m-0 leading-relaxed">
          <strong>Zero-API Stylometric Estimate:</strong> Checks sentence rhythm, AI phrase patterns, repetition, and human voice signals 100% locally in your browser. Stylometric detectors are pattern indicators (~70–80% helpful on 100+ word English passages) — never forensic proof.
        </p>
      </div>

      {/* Input Mode Switcher */}
      <div
        role="tablist"
        aria-label="Choose input type for AI pattern detection"
        className="flex flex-wrap gap-2 border-b border-[var(--color-border-soft)] pb-3"
      >
        {(
          [
            { id: "text", label: "Paste Text", icon: Type },
            { id: "pdf", label: "Upload PDF", icon: FileText },
            { id: "image", label: "Upload Image / Screenshot", icon: ImageIcon },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => {
                setActiveTab(tab.id);
                setErrorMsg(null);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[8px] border px-3.5 py-2 text-xs sm:text-sm font-bold cursor-pointer wh-transition",
                selected
                  ? "border-[var(--color-royal-blue)] bg-[var(--color-royal-blue)] text-white"
                  : "border-[var(--color-border-soft)] bg-white text-[var(--color-navy)] hover:border-[var(--color-electric-blue)]"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Input Panels */}
      {activeTab === "text" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="ai-detector-textarea"
              className="text-sm font-bold text-[var(--color-navy)]"
            >
              Paste or Edit Text to Analyze
            </label>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setTextInput(SAMPLE_AI_TEXT);
                  setAnalyzedText(SAMPLE_AI_TEXT);
                  setSourceInfo("Sample AI-patterned essay");
                  setErrorMsg(null);
                }}
                className="rounded-full border border-[var(--color-border-soft)] bg-white px-2.5 py-1 font-semibold text-[var(--color-royal-blue)] hover:bg-[var(--color-bg-light)] cursor-pointer"
              >
                Try AI Sample
              </button>
              <button
                type="button"
                onClick={() => {
                  setTextInput(SAMPLE_HUMAN_TEXT);
                  setAnalyzedText(SAMPLE_HUMAN_TEXT);
                  setSourceInfo("Sample human note");
                  setErrorMsg(null);
                }}
                className="rounded-full border border-[var(--color-border-soft)] bg-white px-2.5 py-1 font-semibold text-[var(--color-navy)] hover:border-[var(--color-electric-blue)] cursor-pointer"
              >
                Try Human Sample
              </button>
            </div>
          </div>

          <textarea
            id="ai-detector-textarea"
            rows={7}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Paste at least 80–150 words of English essay, article, assignment, or email copy here..."
            className="w-full rounded-[12px] border border-[var(--color-border-soft)] bg-white p-3.5 text-sm leading-relaxed text-[var(--color-navy)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-electric-blue)] focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[var(--color-text-muted)]">
              {textInput.trim() ? textInput.trim().split(/\s+/).length : 0} words typed
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {(textInput || analyzedText) && (
                <Button type="button" variant="secondary" size="sm" onClick={handleReset}>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </Button>
              )}
              <Button type="button" variant="primary" size="md" onClick={handleAnalyzeTextClick}>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Analyze AI Patterns</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {activeTab === "pdf" && (
        <UploadDropzone
          acceptedExtensions={[".pdf"]}
          acceptedMimeTypes={["application/pdf"]}
          maxRecommendedMb={60}
          onFilesAccepted={(files) => void handlePdfUpload(files)}
        />
      )}

      {activeTab === "image" && (
        <UploadDropzone
          acceptedExtensions={[".jpg", ".jpeg", ".png", ".webp"]}
          acceptedMimeTypes={["image/jpeg", "image/png", "image/webp"]}
          maxRecommendedMb={30}
          onFilesAccepted={(files) => void handleImageUpload(files)}
        />
      )}

      {isBusy && (
        <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4">
          <ProgressBar value={progressPct} label={progressText || "Extracting text on your device..."} />
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs sm:text-sm text-[#B91C1C]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Results Dashboard */}
      {result.wordCount > 0 && !isBusy && (
        <div className="space-y-5 border-t border-[var(--color-border-soft)] pt-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* Primary Likelihood Score Card */}
            <div className="md:col-span-5 rounded-[14px] border border-[var(--color-border-soft)] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Estimated AI Pattern Score
                </span>
                <span
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-[11px] font-bold",
                    result.aiLikelihoodPercent >= 68
                      ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                      : result.aiLikelihoodPercent >= 42
                      ? "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                      : "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]"
                  )}
                >
                  {result.verdictLabel}
                </span>
              </div>

              <div className="flex items-baseline gap-3">
                <span className="text-4xl font-extrabold tabular-nums text-[var(--color-navy)]">
                  {result.aiLikelihoodPercent}%
                </span>
                <span className="text-xs font-semibold text-[var(--color-text-muted)]">
                  ({result.humanLikelihoodPercent}% natural variation)
                </span>
              </div>

              {/* Dual Progress Track */}
              <div className="h-3 w-full overflow-hidden rounded-full bg-[#16A34A]/20 flex">
                <div
                  className={cn(
                    "h-full transition-all duration-300",
                    result.aiLikelihoodPercent >= 68
                      ? "bg-[#EF4444]"
                      : result.aiLikelihoodPercent >= 42
                      ? "bg-[#F59E0B]"
                      : "bg-[#087BFA]"
                  )}
                  style={{ width: `${result.aiLikelihoodPercent}%` }}
                />
              </div>

              <div className="text-xs text-[var(--color-text-muted)] space-y-1 pt-1">
                <div>
                  <strong>{result.wordCount}</strong> words · <strong>{result.sentenceCount}</strong>{" "}
                  sentence{result.sentenceCount === 1 ? "" : "s"}
                  {sourceInfo ? ` · Source: ${sourceInfo}` : ""}
                </div>
                <div className="font-medium text-[var(--color-navy)]">{result.confidenceNote}</div>
              </div>
            </div>

            {/* Signal Breakdown Bars */}
            <div className="md:col-span-7 rounded-[14px] border border-[var(--color-border-soft)] bg-white p-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                5-Signal Stylometric Breakdown
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SignalBar label="Sentence Rhythm Uniformity" value={result.signals.sentenceUniformity} />
                <SignalBar label="AI Discourse Phrase Footprint" value={result.signals.phraseFootprint} />
                <SignalBar label="Repetition & Opener Density" value={result.signals.repetitionAndDiversity} />
                <SignalBar label="Structural Symmetry" value={result.signals.structuralSymmetry} />
              </div>
              <SignalBar
                label="Conversational Human Voice Offset (lower AI risk)"
                value={result.signals.humanVoiceOffset}
                tone="green"
              />
            </div>
          </div>

          {/* Detected Phrases */}
          {result.detectedMarkers.length > 0 && (
            <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                Detected Formulaic / LLM-Common Phrases ({result.detectedMarkers.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {result.detectedMarkers.map((phrase) => (
                  <span
                    key={phrase}
                    className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-xs font-semibold text-[#B45309]"
                  >
                    {phrase}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Sentence-by-Sentence Breakdown */}
          <div className="rounded-[14px] border border-[var(--color-border-soft)] bg-white p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[var(--color-navy)]">
                Sentence-by-Sentence Pattern Breakdown
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[var(--color-text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" /> High AI pattern
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" /> Mixed
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#087BFA]" /> Natural variation
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {result.sentences.map((s, idx) => (
                <div
                  key={`${idx}-${s.text.slice(0, 16)}`}
                  className={cn(
                    "rounded-[8px] px-3 py-2 text-sm leading-relaxed",
                    getSentenceHighlightClass(s.risk)
                  )}
                >
                  <p className="m-0">{s.text}</p>
                  <div className="mt-1 text-[11px] font-semibold text-[var(--color-text-muted)]">
                    {s.reasons.join(" · ")}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
