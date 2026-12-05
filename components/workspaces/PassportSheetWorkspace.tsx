"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { ToolDefinition } from "@/lib/tool-types";
import type { BgRemoveMode } from "@/lib/processors/bg-remove";
import {
  PASSPORT_PHOTO_PRESETS,
  SHEET_PAPERS,
  calculateSheetGridLayout,
  generatePassportPhotoSheet,
  type PassportPresetId,
  type SheetExportFormat,
  type SheetPackAlignment,
  type SheetPaperId,
} from "@/lib/processors/passport-sheet";
import { loadImageElementFromFile } from "@/lib/processors/image-core";
import { stripExtension } from "@/lib/utils";
import { UploadDropzone } from "@/components/tools/UploadDropzone";
import { OptionCards } from "@/components/ui/OptionCards";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ErrorState } from "@/components/ui/ErrorState";
import { useToast } from "@/components/ui/Toast";
import { trackToolEvent } from "@/lib/analytics";
import { SharedResultBar, type ProcessedOutput } from "./SharedResultBar";

export function PassportSheetWorkspace({ tool }: { tool: ToolDefinition }) {
  const { pushToast } = useToast();

  const [file, setFile] = useState<File | null>(null);
  const [naturalDim, setNaturalDim] = useState({ width: 0, height: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedOutput | null>(null);

  // Sheet dimensions & preset
  const [paper, setPaper] = useState<SheetPaperId>("A4");
  const [preset, setPreset] = useState<PassportPresetId>("india-35x45");
  const [photoWMm, setPhotoWMm] = useState(35);
  const [photoHMm, setPhotoHMm] = useState(45);
  const [gapMm, setGapMm] = useState(3);
  const [pageMarginMm, setPageMarginMm] = useState(5);
  const [copiesMode, setCopiesMode] = useState<"fill" | "custom">("custom");
  const [customCopies, setCustomCopies] = useState(8);
  const [packAlignment, setPackAlignment] = useState<SheetPackAlignment>("top-left");
  const [autoRotateTile, setAutoRotateTile] = useState(true);
  const [fitCountOnSheet, setFitCountOnSheet] = useState(true);

  // Optional face detection & background change
  const [autoDetectFace, setAutoDetectFace] = useState(true);
  const [facesDetected, setFacesDetected] = useState<number | null>(null);
  const [changeBackground, setChangeBackground] = useState(false);
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [bgMode, setBgMode] = useState<BgRemoveMode>("auto");
  const [bgSensitivity, setBgSensitivity] = useState(45);

  // Border & cut lines & export format
  const [showBorder, setShowBorder] = useState(true);
  const [borderColor, setBorderColor] = useState("#64748B");
  const [showCutGuides, setShowCutGuides] = useState(true);
  const [outputFormat, setOutputFormat] = useState<SheetExportFormat>("application/pdf");

  // Live preview sheet
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const layout = useMemo(
    () =>
      calculateSheetGridLayout({
        paper,
        photoWidthMm: photoWMm,
        photoHeightMm: photoHMm,
        gapMm,
        pageMarginMm,
        copies: copiesMode === "fill" ? "fill" : customCopies,
        packAlignment,
        autoRotateTile,
        fitCountOnSheet,
      }),
    [paper, photoWMm, photoHMm, gapMm, pageMarginMm, copiesMode, customCopies, packAlignment, autoRotateTile, fitCountOnSheet]
  );

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    let createdUrl: string | null = null;

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const out = await generatePassportPhotoSheet(file, {
            paper,
            photoWidthMm: photoWMm,
            photoHeightMm: photoHMm,
            gapMm,
            pageMarginMm,
            copies: copiesMode === "fill" ? "fill" : customCopies,
            packAlignment,
            autoRotateTile,
            fitCountOnSheet,
            dpi: 140, // Snappy live preview DPI; final download uses crisp 300 DPI
            autoDetectFace,
            changeBackground,
            bgColor,
            bgMode,
            bgSensitivity,
            showBorder,
            borderColor,
            borderThicknessMm: 0.35,
            showCutGuides,
            outputFormat: "image/jpeg",
          });
          if (cancelled) return;
          createdUrl = URL.createObjectURL(out.previewBlob);
          setPreviewUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return createdUrl;
          });
          setFacesDetected(out.facesDetected);
        } catch {
          // Non-fatal during interactive preview tuning
        }
      })();
    }, 160);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [
    file,
    paper,
    photoWMm,
    photoHMm,
    gapMm,
    pageMarginMm,
    copiesMode,
    customCopies,
    autoDetectFace,
    changeBackground,
    bgColor,
    bgMode,
    bgSensitivity,
    showBorder,
    borderColor,
    showCutGuides,
    packAlignment,
    autoRotateTile,
    fitCountOnSheet,
  ]);

  const resetAll = () => {
    setFile(null);
    setResult(null);
    setError(null);
    setNaturalDim({ width: 0, height: 0 });
    setFacesDetected(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const handleFileAccepted = async (accepted: File[]) => {
    const picked = accepted[0];
    if (!picked) return;
    setError(null);
    setResult(null);
    setFile(picked);
    try {
      const loaded = await loadImageElementFromFile(picked);
      setNaturalDim({ width: loaded.width, height: loaded.height });
      loaded.cleanup();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not decode uploaded photo.");
    }
  };

  const applyPreset = (id: PassportPresetId) => {
    setPreset(id);
    if (id !== "custom") {
      const cfg = PASSPORT_PHOTO_PRESETS[id];
      setPhotoWMm(cfg.widthMm);
      setPhotoHMm(cfg.heightMm);
    }
  };

  const runAction = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    const startedAt = performance.now();

    try {
      const generated = await generatePassportPhotoSheet(file, {
        paper,
        photoWidthMm: photoWMm,
        photoHeightMm: photoHMm,
        gapMm,
        pageMarginMm,
        copies: copiesMode === "fill" ? "fill" : customCopies,
        packAlignment,
        autoRotateTile,
        fitCountOnSheet,
        dpi: 300,
        autoDetectFace,
        changeBackground,
        bgColor,
        bgMode,
        bgSensitivity,
        showBorder,
        borderColor,
        borderThicknessMm: 0.35,
        showCutGuides,
        outputFormat,
      });

      const ext =
        outputFormat === "application/pdf"
          ? "pdf"
          : outputFormat === "image/png"
          ? "png"
          : "jpg";

      setResult({
        blob: generated.blob,
        filename: `${stripExtension(file.name)}-passport-sheet-${paper.toLowerCase()}.${ext}`,
        beforeBytes: file.size,
        note: `Arranged ${generated.layout.placedCopies} passport photos (${generated.layout.cols} × ${generated.layout.rows}) at true 300 DPI on ${SHEET_PAPERS[paper].label}.`,
        durationMs: performance.now() - startedAt,
      });

      trackToolEvent("tool_completed", { tool_slug: tool.slug, category: tool.category });
      pushToast({
        tone: "success",
        title: "Passport sheet ready",
        description: `${generated.layout.placedCopies} photos ready for 100% scale printing.`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate print sheet.");
      trackToolEvent("tool_failed", { tool_slug: tool.slug, category: tool.category });
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return <SharedResultBar result={result} onReset={resetAll} />;
  }

  return (
    <div className="space-y-6">
      {!file ? (
        <UploadDropzone
          acceptedExtensions={tool.acceptedExtensions}
          acceptedMimeTypes={tool.acceptedMimeTypes}
          maxRecommendedMb={tool.maxRecommendedMb}
          multiple={false}
          label="Upload portrait photo for passport sheet"
          onFilesAccepted={(accepted) => void handleFileAccepted(accepted)}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[var(--color-navy)]">
                {file.name}
                {naturalDim.width > 0 ? ` (${naturalDim.width} × ${naturalDim.height} px)` : ""}
              </h2>
              <p className="text-xs text-[var(--color-text-muted)]">
                Grid: {layout.cols} cols × {layout.rows} rows · {layout.placedCopies} photos on {paper}
                {layout.rotatedTile ? " (90° paper-saver tile rotation)" : ""}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={resetAll}>
              Change photo
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Live Printable Sheet Preview */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
              <div className="w-full max-w-[300px] overflow-hidden rounded-[6px] border border-[var(--color-border-soft)] bg-white shadow-sm">
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt={`Live ${paper} passport print sheet preview`}
                    className="w-full h-auto block"
                  />
                ) : (
                  <div className="flex aspect-[210/297] items-center justify-center text-xs text-[var(--color-text-muted)]">
                    Rendering print sheet preview...
                  </div>
                )}
              </div>
              <p className="mt-2.5 text-center text-xs text-[var(--color-text-muted)]">
                True-to-mm 300 DPI layout · Print at <strong>100% scale (Actual Size)</strong>
              </p>
              {facesDetected !== null && (
                <p className="mt-1 text-center text-xs font-semibold text-[var(--color-royal-blue)]">
                  {facesDetected > 0 && autoDetectFace
                    ? `✓ Face auto-detected & centered (${facesDetected})`
                    : "Standard centered passport framing"}
                </p>
              )}
              <div className="mt-2 w-full rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3 py-2 text-center text-xs text-[var(--color-navy)]">
                {layout.packAlignment === "left-column" ? (
                  <span>
                    Packed along <strong>Left Side</strong> · <strong>{layout.savedAreaPct}%</strong> right-side blank sheet saved ({layout.savedRightMm} mm wide)
                  </span>
                ) : layout.packAlignment === "center" ? (
                  <span>Centered grid · {layout.savedBottomMm} mm margin remaining below</span>
                ) : (
                  <span>
                    Packed from <strong>{layout.packAlignment === "top-right" ? "Top-Right" : "Top-Left"}</strong> ·{" "}
                    <strong>{layout.savedAreaPct}%</strong> blank {paper} paper saved ({layout.savedBottomMm} mm bottom reusable)
                  </span>
                )}
                {layout.wasCompacted && (
                  <div className="mt-0.5 text-[11px] text-[var(--color-royal-blue)]">
                    Auto-compacted to {layout.photoWidthMm} × {layout.photoHeightMm} mm slots to fit all {layout.placedCopies} photos on 1 {paper} sheet.
                  </div>
                )}
              </div>
            </div>

            {/* Sheet & Background Options */}
            <div className="lg:col-span-7 space-y-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4 sm:p-5">
              <OptionCards
                legend="Paper Sheet Size"
                columns={3}
                mobileColumns={1}
                value={paper}
                onChange={(val) => setPaper(val)}
                options={[
                  { value: "A4", label: "A4 Paper", hint: "210 × 297 mm" },
                  { value: "4x6", label: "4 × 6 Photo", hint: "102 × 152 mm" },
                  { value: "Letter", label: "Letter", hint: "216 × 279 mm" },
                ]}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="ps-preset" className="block text-xs font-semibold text-[var(--color-navy)]">
                    Passport Size Preset
                  </label>
                  <select
                    id="ps-preset"
                    value={preset}
                    onChange={(e) => applyPreset(e.target.value as PassportPresetId)}
                    className="wh-select mt-1 min-h-10 w-full px-3 text-sm"
                  >
                    <option value="india-35x45">India Passport / Visa (35 × 45 mm)</option>
                    <option value="us-51x51">US / Overseas 2×2 in (51 × 51 mm)</option>
                    <option value="stamp-25x35">Stamp / Exam Card (25 × 35 mm)</option>
                    <option value="custom">Custom Dimensions (mm)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="ps-w" className="block text-xs font-semibold text-[var(--color-navy)]">
                      Photo W (mm)
                    </label>
                    <input
                      id="ps-w"
                      type="number"
                      min={15}
                      max={100}
                      value={photoWMm}
                      onChange={(e) => {
                        setPreset("custom");
                        setPhotoWMm(Math.max(10, Number(e.target.value) || 35));
                      }}
                      className="mt-1 min-h-10 w-full rounded-[6px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="ps-h" className="block text-xs font-semibold text-[var(--color-navy)]">
                      Photo H (mm)
                    </label>
                    <input
                      id="ps-h"
                      type="number"
                      min={15}
                      max={120}
                      value={photoHMm}
                      onChange={(e) => {
                        setPreset("custom");
                        setPhotoHMm(Math.max(10, Number(e.target.value) || 45));
                      }}
                      className="mt-1 min-h-10 w-full rounded-[6px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Face Framing & Background Removal Option */}
              <div className="rounded-[10px] border border-[var(--color-border-soft)] bg-white p-3.5 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold text-[var(--color-navy)]">
                      Auto-Detect Face &amp; Smart Passport Crop
                    </div>
                    <div className="text-xs text-[var(--color-text-muted)]">
                      Locates your face &amp; eyes automatically to frame head &amp; shoulders accurately.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoDetectFace}
                    onChange={(e) => setAutoDetectFace(e.target.checked)}
                    className="h-4 w-4 accent-[var(--color-electric-blue)]"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 border-t border-[var(--color-border-soft)] pt-3 cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold text-[var(--color-navy)]">
                      Change Photo Background (Optional)
                    </div>
                    <div className="text-xs text-[var(--color-text-muted)]">
                      Replace wall/studio background with clean White or Passport Blue, or leave off to keep original.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={changeBackground}
                    onChange={(e) => setChangeBackground(e.target.checked)}
                    className="h-4 w-4 accent-[var(--color-electric-blue)]"
                  />
                </label>

                {changeBackground && (
                  <div className="space-y-3 border-t border-[var(--color-border-soft)] pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {[
                        { label: "Pure White", hex: "#FFFFFF" },
                        { label: "Passport Blue", hex: "#DBEAFE" },
                        { label: "Sky Blue", hex: "#BFDBFE" },
                        { label: "Light Gray", hex: "#F1F5F9" },
                      ].map((c) => (
                        <Button
                          key={c.hex}
                          variant={bgColor === c.hex ? "primary" : "secondary"}
                          size="sm"
                          onClick={() => setBgColor(c.hex)}
                        >
                          {c.label}
                        </Button>
                      ))}
                      <label className="flex items-center gap-1.5 rounded-[8px] border border-[var(--color-border-soft)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--color-navy)] cursor-pointer">
                        <span>Custom</span>
                        <input
                          type="color"
                          value={bgColor}
                          onChange={(e) => setBgColor(e.target.value)}
                          aria-label="Custom passport background color"
                          className="h-5 w-6 border-0 bg-transparent p-0 cursor-pointer"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="ps-bg-mode" className="block text-xs font-semibold text-[var(--color-navy)]">
                          Cutout Style
                        </label>
                        <select
                          id="ps-bg-mode"
                          value={bgMode}
                          onChange={(e) => setBgMode(e.target.value as BgRemoveMode)}
                          className="wh-select mt-1 min-h-9 w-full px-2.5 text-xs"
                        >
                          <option value="auto">Auto Neural AI + Face Lock (Best Accuracy)</option>
                          <option value="portrait">Fast Portrait AI + Face Lock</option>
                        </select>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs font-semibold text-[var(--color-navy)]">
                          <label htmlFor="ps-bg-sens">BG Sensitivity</label>
                          <span>{bgSensitivity}%</span>
                        </div>
                        <input
                          id="ps-bg-sens"
                          type="range"
                          min={15}
                          max={85}
                          step={2}
                          value={bgSensitivity}
                          onChange={(e) => setBgSensitivity(Number(e.target.value))}
                          className="wh-range mt-2 w-full"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Margin / Gap / Border / Copies */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-[var(--color-navy)]">
                    <label htmlFor="ps-gap">Margin Between Photos</label>
                    <span>{gapMm} mm</span>
                  </div>
                  <input
                    id="ps-gap"
                    type="range"
                    min={0}
                    max={15}
                    step={1}
                    value={gapMm}
                    onChange={(e) => setGapMm(Number(e.target.value))}
                    className="wh-range mt-1.5 w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-[var(--color-navy)]">
                    <label htmlFor="ps-margin">Outer Page Margin</label>
                    <span>{pageMarginMm} mm</span>
                  </div>
                  <input
                    id="ps-margin"
                    type="range"
                    min={3}
                    max={25}
                    step={1}
                    value={pageMarginMm}
                    onChange={(e) => setPageMarginMm(Number(e.target.value))}
                    className="wh-range mt-1.5 w-full"
                  />
                </div>
              </div>

              {/* Number of Photos Selector + Paper-Saving Packing Direction */}
              <div className="space-y-3 rounded-[10px] border border-[var(--color-border-soft)] bg-white p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-navy)]">
                    Number of Photos (Fills Sheet Tightly)
                  </span>
                  <span className="text-xs font-semibold text-[var(--color-royal-blue)]">
                    Showing {layout.placedCopies} photos
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[4, 6, 8, 12, 16, 24, 30, 36, 40].map((count) => (
                    <Button
                      key={count}
                      variant={copiesMode === "custom" && customCopies === count ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => {
                        setCopiesMode("custom");
                        setCustomCopies(count);
                      }}
                    >
                      {count}
                    </Button>
                  ))}
                  <Button
                    variant={copiesMode === "fill" ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => setCopiesMode("fill")}
                  >
                    Max Fit ({calculateSheetGridLayout({
                      paper,
                      photoWidthMm: photoWMm,
                      photoHeightMm: photoHMm,
                      gapMm,
                      pageMarginMm,
                      copies: "fill",
                      autoRotateTile,
                    }).maxCopies})
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label htmlFor="ps-copies" className="text-xs font-semibold text-[var(--color-navy)]">
                      Custom Count:
                    </label>
                    <input
                      id="ps-copies"
                      type="number"
                      min={1}
                      max={80}
                      value={copiesMode === "fill" ? layout.maxCopies : customCopies}
                      onChange={(e) => {
                        setCopiesMode("custom");
                        setCustomCopies(Math.max(1, Math.min(80, Number(e.target.value) || 1)));
                      }}
                      className="min-h-9 w-20 rounded-[6px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm font-semibold text-[var(--color-navy)]"
                    />
                  </div>

                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-navy)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoRotateTile}
                      onChange={(e) => setAutoRotateTile(e.target.checked)}
                      className="h-4 w-4 accent-[var(--color-electric-blue)]"
                    />
                    <span>Auto-rotate 90° if more fit</span>
                  </label>

                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-navy)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={fitCountOnSheet}
                      onChange={(e) => setFitCountOnSheet(e.target.checked)}
                      className="h-4 w-4 accent-[var(--color-electric-blue)]"
                    />
                    <span>Fit requested count on 1 {paper} page</span>
                  </label>
                </div>

                <div className="border-t border-[var(--color-border-soft)] pt-2.5">
                  <div className="mb-1.5 text-xs font-semibold text-[var(--color-navy)]">
                    Paper-Saving Packing Side (Leave Blank Sheet Reusable)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: "top-left" as const, label: "Top-Left (Save Bottom Paper)" },
                      { id: "left-column" as const, label: "Left Edge (Save Right Paper)" },
                      { id: "top-right" as const, label: "Top-Right" },
                      { id: "center" as const, label: "Centered Grid" },
                    ].map((opt) => (
                      <Button
                        key={opt.id}
                        variant={packAlignment === opt.id ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => setPackAlignment(opt.id)}
                      >
                        {opt.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-center">
                <div className="space-y-2 rounded-[8px] border border-[var(--color-border-soft)] bg-white p-3 sm:col-span-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-[var(--color-navy)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showBorder}
                      onChange={(e) => setShowBorder(e.target.checked)}
                      className="h-4 w-4 accent-[var(--color-electric-blue)]"
                    />
                    <span>Show photo border</span>
                    {showBorder && (
                      <input
                        type="color"
                        value={borderColor}
                        onChange={(e) => setBorderColor(e.target.value)}
                        aria-label="Photo border color"
                        className="ml-auto h-5 w-6 border-0 bg-transparent p-0 cursor-pointer"
                      />
                    )}
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-[var(--color-navy)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showCutGuides}
                      onChange={(e) => setShowCutGuides(e.target.checked)}
                      className="h-4 w-4 accent-[var(--color-electric-blue)]"
                    />
                    <span>Show scissor cut guides</span>
                  </label>
                </div>
              </div>

              <OptionCards
                legend="Download Print Format"
                columns={3}
                mobileColumns={3}
                value={outputFormat}
                onChange={(val) => setOutputFormat(val)}
                options={[
                  { value: "application/pdf", label: "Print PDF", hint: "Exact mm scale" },
                  { value: "image/jpeg", label: "JPG (300 DPI)", hint: "Universal lab print" },
                  { value: "image/png", label: "PNG (Lossless)", hint: "Sharpest edges" },
                ]}
              />
            </div>
          </div>

          {busy && <ProgressBar label="Generating 300 DPI printable passport sheet..." />}
          {error && <ErrorState message={error} onRetry={() => setError(null)} retryLabel="Dismiss" />}

          <Button
            variant="primary"
            size="lg"
            isLoading={busy}
            disabled={busy}
            onClick={() => void runAction()}
            className="w-full sm:w-auto"
          >
            Generate Print Sheet ({layout.placedCopies} Photos)
          </Button>
        </div>
      )}
    </div>
  );
}
