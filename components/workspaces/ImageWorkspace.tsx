"use client";

import React, { useEffect, useRef, useState } from "react";
import { FlipHorizontal2, FlipVertical2, Image as ImageIcon, RotateCcw, RotateCw } from "lucide-react";
import type { ToolDefinition } from "@/lib/tool-types";
import { getOptimalConcurrency, mapWithConcurrency } from "@/lib/processors/concurrency";
import {
  calculateAspectDimensions,
  loadImageElementFromFile,
  renderImageTransformed,
  type OutputImageFormat,
} from "@/lib/processors/image-core";
import {
  compositeCutoutWithBackground,
  computeBackgroundAlphaCutout,
  removeImageBackground,
  type BgBrushStroke,
  type BgCutoutCache,
  type BgRemoveMode,
} from "@/lib/processors/bg-remove";
import { createZipBlob } from "@/lib/processors/zip-core";
import { stripExtension } from "@/lib/utils";
import { UploadDropzone } from "@/components/tools/UploadDropzone";
import { FileList, type ManagedFileItem } from "@/components/tools/FileList";
import { OptionCards } from "@/components/ui/OptionCards";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ErrorState } from "@/components/ui/ErrorState";
import { useToast } from "@/components/ui/Toast";
import { trackToolEvent } from "@/lib/analytics";
import { SharedResultBar, type ProcessedOutput } from "./SharedResultBar";

export function ImageWorkspace({ tool }: { tool: ToolDefinition }) {
  const { pushToast } = useToast();
  const mode = tool.interactionMode;

  const [files, setFiles] = useState<ManagedFileItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedOutput | null>(null);

  // Compress / Convert state
  const [quality, setQuality] = useState(0.78);
  const [outFormat, setOutFormat] = useState<OutputImageFormat>(
    mode === "remove-background" ? "image/png" : "image/jpeg"
  );

  // Background Remover state
  const [bgMode, setBgMode] = useState<BgRemoveMode>("auto");
  const [bgSensitivity, setBgSensitivity] = useState(45);
  const [bgFeather, setBgFeather] = useState(1.5);
  const [bgRemoveHoles, setBgRemoveHoles] = useState(false);
  const [bgFill, setBgFill] = useState<string>("transparent");
  const [bgImageFile, setBgImageFile] = useState<File | null>(null);
  const [bgPreviewUrl, setBgPreviewUrl] = useState<string | null>(null);
  const [bgStatusText, setBgStatusText] = useState<string>("Initializing AI cutout...");
  const [bgRemovedLivePct, setBgRemovedLivePct] = useState<number | null>(null);
  const [bgBrushTool, setBgBrushTool] = useState<"none" | "keep" | "erase">("none");
  const [bgBrushSizePct, setBgBrushSizePct] = useState(0.035);
  const [bgBrushStrokes, setBgBrushStrokes] = useState<BgBrushStroke[]>([]);
  const [isBgPainting, setIsBgPainting] = useState(false);
  const bgPreviewBoxRef = useRef<HTMLDivElement>(null);
  const [bgCutoutCache, setBgCutoutCache] = useState<{
    key: string;
    data: BgCutoutCache;
  } | null>(null);

  // Rotate & Flip state (used by rotate-image & crop-image)
  const [rotateDeg, setRotateDeg] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [flipY, setFlipY] = useState(false);

  // Resize state
  const [naturalDim, setNaturalDim] = useState({ width: 0, height: 0 });
  const [targetW, setTargetW] = useState(800);
  const [targetH, setTargetH] = useState(600);
  const [lockAspect, setLockAspect] = useState(true);

  // Crop state
  const [cropPreviewUrl, setCropPreviewUrl] = useState<string | null>(null);
  const [cropAspect, setCropAspect] = useState<"free" | "1:1" | "4:3" | "16:9" | "35:45">("free");
  const [cropX, setCropX] = useState(5);
  const [cropY, setCropY] = useState(5);
  const [cropW, setCropW] = useState(90);
  const [cropH, setCropH] = useState(90);

  const primaryFile = files[0]?.file ?? null;

  useEffect(() => {
    return () => {
      if (cropPreviewUrl) URL.revokeObjectURL(cropPreviewUrl);
    };
  }, [cropPreviewUrl]);

  // Cache key only depends on image & AI engine so sliders/brush/backdrop apply in <12ms
  const bgFileKey = primaryFile
    ? `${primaryFile.name}-${primaryFile.size}-${primaryFile.lastModified}-${bgMode}`
    : "";

  // Stage 1: Compute AI cutout with instant face-lock preliminary preview & live download progress
  useEffect(() => {
    if (mode !== "remove-background" || !primaryFile) return;
    let cancelled = false;

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          setBgStatusText("Detecting face & running neural AI...");
          const cutout = await computeBackgroundAlphaCutout(primaryFile, {
            mode: bgMode,
            sensitivity: bgSensitivity,
            edgeFeather: bgFeather,
            removeInnerHoles: bgRemoveHoles,
            onProgress: (_pct, lbl) => {
              if (!cancelled && lbl) setBgStatusText(lbl);
            },
            onPreliminaryCutout: (prelim) => {
              if (!cancelled) {
                setBgCutoutCache({ key: bgFileKey, data: prelim });
              }
            },
          });
          if (cancelled) return;
          setBgCutoutCache({ key: bgFileKey, data: cutout });
        } catch {
          // Non-fatal during preview; main action reports decode error
        }
      })();
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mode, primaryFile, bgFileKey, bgMode, bgRemoveHoles, bgSensitivity, bgFeather]);

  // Stage 2: Composite cached alpha onto Transparent, Solid Color, or Custom Photo (<12ms)
  useEffect(() => {
    if (
      mode !== "remove-background" ||
      !primaryFile ||
      !bgCutoutCache ||
      bgCutoutCache.key !== bgFileKey
    ) {
      return;
    }
    let cancelled = false;
    let generatedUrl: string | null = null;

    void (async () => {
      try {
        const composited = await compositeCutoutWithBackground(
          primaryFile,
          bgCutoutCache.data,
          {
            sensitivity: bgSensitivity,
            edgeFeather: bgFeather,
            brushStrokes: bgBrushStrokes,
            bgFill,
            bgImageFile,
            outputFormat: "image/png",
          }
        );
        if (cancelled) return;
        generatedUrl = URL.createObjectURL(composited.blob);
        setBgPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return generatedUrl;
        });
        setBgRemovedLivePct(composited.removedPercent);
      } catch {
        // Non-fatal during preview composition
      }
    })();

    return () => {
      cancelled = true;
      if (generatedUrl) URL.revokeObjectURL(generatedUrl);
    };
  }, [
    mode,
    primaryFile,
    bgCutoutCache,
    bgFileKey,
    bgSensitivity,
    bgFeather,
    bgBrushStrokes,
    bgFill,
    bgImageFile,
  ]);

  const resetAll = () => {
    if (cropPreviewUrl) URL.revokeObjectURL(cropPreviewUrl);
    setBgPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setBgCutoutCache(null);
    setBgImageFile(null);
    setBgBrushStrokes([]);
    setBgBrushTool("none");
    setBgRemovedLivePct(null);
    setRotateDeg(0);
    setFlipX(false);
    setFlipY(false);
    setCropPreviewUrl(null);
    setFiles([]);
    setResult(null);
    setError(null);
    setProgress(undefined);
  };

  const handleFilesAccepted = async (accepted: File[]) => {
    setError(null);
    setResult(null);

    if (tool.multipleFiles) {
      setFiles((prev) => [
        ...prev,
        ...accepted.map((file, idx) => ({ id: `${Date.now()}-${idx}-${file.name}`, file })),
      ]);
      return;
    }

    const file = accepted[0];
    setFiles([{ id: `${Date.now()}-${file.name}`, file }]);

    if (
      mode === "resize-image" ||
      mode === "crop-image" ||
      mode === "remove-background" ||
      mode === "rotate-image"
    ) {
      try {
        const loaded = await loadImageElementFromFile(file);
        setNaturalDim({ width: loaded.width, height: loaded.height });
        setTargetW(loaded.width);
        setTargetH(loaded.height);
        loaded.cleanup();
        setRotateDeg(0);
        setFlipX(false);
        setFlipY(false);

        if (mode === "crop-image" || mode === "rotate-image") {
          setCropPreviewUrl(URL.createObjectURL(file));
          setCropX(5);
          setCropY(5);
          setCropW(90);
          setCropH(90);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not decode image.");
      }
    }
  };

  const applyAspectPreset = (preset: typeof cropAspect) => {
    setCropAspect(preset);
    if (preset === "free" || naturalDim.width === 0 || naturalDim.height === 0) return;
    const [aw, ah] = preset.split(":").map(Number);
    const desiredRatio = aw / ah;
    const imgRatio = naturalDim.width / naturalDim.height;
    let pctW = 80;
    let pctH = 80;
    if (imgRatio > desiredRatio) {
      pctH = 84;
      pctW = Math.min(96, Math.round((pctH * desiredRatio) / imgRatio));
    } else {
      pctW = 84;
      pctH = Math.min(96, Math.round((pctW * imgRatio) / desiredRatio));
    }
    setCropW(pctW);
    setCropH(pctH);
    setCropX(Math.round((100 - pctW) / 2));
    setCropY(Math.round((100 - pctH) / 2));
  };

  const runAction = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setError(null);
    setProgress(15);
    const startedAt = performance.now();

    try {
      const elapsed = () => performance.now() - startedAt;
      const beforeBytes = files.reduce((s, item) => s + item.file.size, 0);

      if (mode === "compress-image" || mode === "convert-image") {
        const outputs = await mapWithConcurrency(
          files,
          getOptimalConcurrency(4),
          async (entry) => {
            const item = entry.file;
            const targetMime: OutputImageFormat =
              mode === "compress-image"
                ? item.type === "image/png"
                  ? "image/png"
                  : item.type === "image/webp"
                  ? "image/webp"
                  : "image/jpeg"
                : outFormat;
            const ext =
              targetMime === "image/png" ? "png" : targetMime === "image/webp" ? "webp" : "jpg";
            const res = await renderImageTransformed(item, {
              format: targetMime,
              quality,
            });
            // In Compress Image, if output grew >= input size, keep original smaller bytes untouched
            const keepOriginal = mode === "compress-image" && res.blob.size >= item.size;
            return {
              filename: `${stripExtension(item.name)}${mode === "compress-image" ? "-compressed" : ""}.${ext}`,
              blob: keepOriginal ? item : res.blob,
              keptOriginal: keepOriginal,
            };
          },
          (done, total) => setProgress(Math.round((done / total) * 100))
        );

        if (outputs.length === 1) {
          setResult({
            blob: outputs[0].blob,
            filename: outputs[0].filename,
            beforeBytes,
            note: outputs[0].keptOriginal
              ? "Your file is already tightly compressed — kept the smaller original bytes untouched."
              : undefined,
            durationMs: elapsed(),
          });
        } else {
          const zip = await createZipBlob(
            outputs.map((o) => ({ filename: o.filename, data: o.blob }))
          );
          setResult({
            blob: zip,
            filename: `webhurry-${mode === "compress-image" ? "compressed" : "converted"}-images.zip`,
            beforeBytes,
            note: `Processed ${outputs.length} images in parallel into a ZIP archive.`,
            durationMs: elapsed(),
          });
        }
      } else if (mode === "resize-image" && primaryFile) {
        const ext = outFormat === "image/png" ? "png" : outFormat === "image/webp" ? "webp" : "jpg";
        const res = await renderImageTransformed(primaryFile, {
          width: targetW,
          height: targetH,
          format: outFormat,
          quality: 0.9,
        });
        setResult({
          blob: res.blob,
          filename: `${stripExtension(primaryFile.name)}-${res.width}x${res.height}.${ext}`,
          beforeBytes,
          note: `Output dimensions: ${res.width} × ${res.height} px.`,
          durationMs: elapsed(),
        });
      } else if (mode === "crop-image" && primaryFile) {
        const sx = Math.round((cropX / 100) * naturalDim.width);
        const sy = Math.round((cropY / 100) * naturalDim.height);
        const sw = Math.max(10, Math.round((cropW / 100) * naturalDim.width));
        const sh = Math.max(10, Math.round((cropH / 100) * naturalDim.height));
        const ext = outFormat === "image/png" ? "png" : outFormat === "image/webp" ? "webp" : "jpg";
        const res = await renderImageTransformed(primaryFile, {
          crop: { sx, sy, sw, sh },
          width: sw,
          height: sh,
          rotateDeg,
          flipX,
          flipY,
          format: outFormat,
          quality: 0.92,
        });
        setResult({
          blob: res.blob,
          filename: `${stripExtension(primaryFile.name)}-cropped.${ext}`,
          beforeBytes,
          note: `Output dimensions: ${res.width} × ${res.height} px${
            rotateDeg !== 0 ? ` · rotated ${rotateDeg}°` : ""
          }.`,
          durationMs: elapsed(),
        });
      } else if (mode === "rotate-image") {
        const ext = outFormat === "image/png" ? "png" : outFormat === "image/webp" ? "webp" : "jpg";
        const outputs = await mapWithConcurrency(
          files,
          getOptimalConcurrency(4),
          async (entry) => {
            const res = await renderImageTransformed(entry.file, {
              rotateDeg,
              flipX,
              flipY,
              format: outFormat,
              quality: 0.95,
            });
            return {
              filename: `${stripExtension(entry.file.name)}-rotated.${ext}`,
              blob: res.blob,
              width: res.width,
              height: res.height,
            };
          },
          (done, total) => setProgress(Math.round((done / total) * 100))
        );
        if (outputs.length === 1) {
          setResult({
            blob: outputs[0].blob,
            filename: outputs[0].filename,
            beforeBytes,
            note: `Transformed (${outputs[0].width} × ${outputs[0].height} px).`,
            durationMs: elapsed(),
          });
        } else {
          const zip = await createZipBlob(outputs.map((o) => ({ filename: o.filename, data: o.blob })));
          setResult({
            blob: zip,
            filename: "webhurry-rotated-images.zip",
            beforeBytes,
            note: `Rotated & flipped ${outputs.length} images into a ZIP archive.`,
            durationMs: elapsed(),
          });
        }
      } else if (mode === "remove-background" && primaryFile) {
        const effectiveFormat: OutputImageFormat =
          bgFill === "transparent" && !bgImageFile && outFormat === "image/jpeg"
            ? "image/png"
            : outFormat;
        const ext =
          effectiveFormat === "image/png"
            ? "png"
            : effectiveFormat === "image/webp"
            ? "webp"
            : "jpg";

        const activeCutout =
          bgCutoutCache && bgCutoutCache.key === bgFileKey ? bgCutoutCache.data : null;

        if (activeCutout) {
          const comp = await compositeCutoutWithBackground(primaryFile, activeCutout, {
            sensitivity: bgSensitivity,
            edgeFeather: bgFeather,
            brushStrokes: bgBrushStrokes,
            bgFill,
            bgImageFile,
            outputFormat: effectiveFormat,
          });
          setResult({
            blob: comp.blob,
            filename: `${stripExtension(primaryFile.name)}-no-bg.${ext}`,
            beforeBytes,
            note: `${activeCutout.engineLabel} · Removed ~${comp.removedPercent}% background${
              activeCutout.faces.length > 0
                ? ` · ${activeCutout.faces.length} face(s) protected`
                : ""
            }.`,
            durationMs: elapsed(),
          });
        } else {
          const res = await removeImageBackground(primaryFile, {
            mode: bgMode,
            sensitivity: bgSensitivity,
            edgeFeather: bgFeather,
            removeInnerHoles: bgRemoveHoles,
            brushStrokes: bgBrushStrokes,
            bgFill,
            bgImageFile,
            outputFormat: effectiveFormat,
            onProgress: (pct, lbl) => {
              setProgress(pct);
              if (lbl) setBgStatusText(lbl);
            },
          });
          setResult({
            blob: res.blob,
            filename: `${stripExtension(primaryFile.name)}-no-bg.${ext}`,
            beforeBytes,
            note: `${res.engineLabel} · Removed ~${res.removedPercent}% background${
              res.facesDetected > 0 ? ` · ${res.facesDetected} face(s) protected` : ""
            }.`,
            durationMs: elapsed(),
          });
        }
      }

      setProgress(100);
      trackToolEvent("tool_completed", { tool_slug: tool.slug, category: tool.category });
      pushToast({
        tone: "success",
        title: `${tool.name} complete`,
        description: "Image processed locally in your browser.",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image processing failed.");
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
      {files.length === 0 ? (
        <UploadDropzone
          acceptedExtensions={tool.acceptedExtensions}
          acceptedMimeTypes={tool.acceptedMimeTypes}
          maxRecommendedMb={tool.maxRecommendedMb}
          multiple={tool.multipleFiles}
          label={tool.multipleFiles ? "Select image files" : "Select image file"}
          onFilesAccepted={(accepted) => void handleFilesAccepted(accepted)}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[var(--color-navy)]">
              {tool.multipleFiles
                ? `${files.length} image(s) selected`
                : `${primaryFile?.name} (${naturalDim.width ? `${naturalDim.width} × ${naturalDim.height} px` : "ready"})`}
            </h2>
            <Button variant="ghost" size="sm" onClick={resetAll}>
              Change image
            </Button>
          </div>

          {tool.multipleFiles && (
            <FileList
              items={files}
              reorderable={false}
              onRemove={(id) => setFiles((prev) => prev.filter((item) => item.id !== id))}
            />
          )}

          {(mode === "compress-image" || mode === "convert-image") && (
            <div className="space-y-4 rounded-[16px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)]/75 p-5 shadow-xs">
              {mode === "convert-image" && (
                <OptionCards
                  legend="Target Format"
                  columns={3}
                  mobileColumns={3}
                  value={outFormat}
                  onChange={(val) => setOutFormat(val)}
                  options={[
                    { value: "image/jpeg", label: "JPG", hint: "Small photo file", icon: <ImageIcon className="h-4 w-4" /> },
                    { value: "image/png", label: "PNG", hint: "Sharp & transparent", icon: <ImageIcon className="h-4 w-4" /> },
                    { value: "image/webp", label: "WebP", hint: "Fast modern web", icon: <ImageIcon className="h-4 w-4" /> },
                  ]}
                />
              )}
              <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="img-qual" className="text-sm font-bold text-[var(--color-navy)]">
                    Quality
                  </label>
                  <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-extrabold text-[var(--color-royal-blue)]">
                    {Math.round(quality * 100)}%
                  </span>
                </div>
                <input
                  id="img-qual"
                  type="range"
                  min={0.2}
                  max={0.98}
                  step={0.04}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="wh-range mt-3 w-full"
                />
              </div>
            </div>
          )}

          {mode === "resize-image" && (
            <div className="space-y-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5">
              <div className="flex flex-wrap gap-2">
                {[25, 50, 75, 100].map((pct) => (
                  <Button
                    key={pct}
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setTargetW(Math.max(1, Math.round((naturalDim.width * pct) / 100)));
                      setTargetH(Math.max(1, Math.round((naturalDim.height * pct) / 100)));
                    }}
                  >
                    {pct}%
                  </Button>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="res-w" className="block text-xs font-semibold text-[var(--color-navy)]">
                    Width (px)
                  </label>
                  <input
                    id="res-w"
                    type="number"
                    min={1}
                    max={10000}
                    value={targetW}
                    onChange={(e) => {
                      const nextW = Math.max(1, Number(e.target.value) || 1);
                      const dims = calculateAspectDimensions(
                        naturalDim.width,
                        naturalDim.height,
                        nextW,
                        undefined,
                        lockAspect
                      );
                      setTargetW(dims.width);
                      if (lockAspect) setTargetH(dims.height);
                    }}
                    className="mt-1 min-h-11 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="res-h" className="block text-xs font-semibold text-[var(--color-navy)]">
                    Height (px)
                  </label>
                  <input
                    id="res-h"
                    type="number"
                    min={1}
                    max={10000}
                    value={targetH}
                    onChange={(e) => {
                      const nextH = Math.max(1, Number(e.target.value) || 1);
                      const dims = calculateAspectDimensions(
                        naturalDim.width,
                        naturalDim.height,
                        undefined,
                        nextH,
                        lockAspect
                      );
                      setTargetH(dims.height);
                      if (lockAspect) setTargetW(dims.width);
                    }}
                    className="mt-1 min-h-11 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-3">
                  <OptionCards
                    legend="Output Format"
                    columns={3}
                    mobileColumns={3}
                    value={outFormat}
                    onChange={(val) => setOutFormat(val)}
                    options={[
                      { value: "image/jpeg", label: "JPG", hint: "Small photo file" },
                      { value: "image/png", label: "PNG", hint: "Crisp & transparent" },
                      { value: "image/webp", label: "WebP", hint: "Modern compact" },
                    ]}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-navy)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={lockAspect}
                  onChange={(e) => setLockAspect(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-electric-blue)]"
                />
                <span>Lock aspect ratio</span>
              </label>
            </div>
          )}

          {mode === "crop-image" && cropPreviewUrl && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="flex items-center justify-center rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
                <div className="relative inline-block overflow-hidden rounded-[6px] border border-[var(--color-border-soft)] bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cropPreviewUrl}
                    alt="Crop preview"
                    className="max-h-80 w-auto block wh-transition"
                    style={{
                      transform: `rotate(${rotateDeg}deg) scaleX(${flipX ? -1 : 1}) scaleY(${flipY ? -1 : 1})`,
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute border-2 border-[var(--color-electric-blue)] bg-[var(--color-electric-blue)]/15"
                    style={{
                      left: `${cropX}%`,
                      top: `${cropY}%`,
                      width: `${cropW}%`,
                      height: `${cropH}%`,
                    }}
                  />
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {(["free", "1:1", "4:3", "16:9", "35:45"] as const).map((ratio) => (
                    <Button
                      key={ratio}
                      variant={cropAspect === ratio ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => applyAspectPreset(ratio)}
                    >
                      {ratio === "35:45" ? "Passport 35:45" : ratio}
                    </Button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 border-y border-[var(--color-border-soft)] py-2.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setRotateDeg((d) => (d + 270) % 360)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>-90°</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setRotateDeg((d) => (d + 90) % 360)}
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>+90°</span>
                  </Button>
                  <Button
                    variant={flipX ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => setFlipX((v) => !v)}
                  >
                    <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Flip H</span>
                  </Button>
                  <Button
                    variant={flipY ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => setFlipY((v) => !v)}
                  >
                    <FlipVertical2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Flip V</span>
                  </Button>
                </div>
                {[
                  { id: "cx", label: "Left offset (%)", val: cropX, max: 90, set: setCropX },
                  { id: "cy", label: "Top offset (%)", val: cropY, max: 90, set: setCropY },
                  { id: "cw", label: "Crop width (%)", val: cropW, max: 100 - cropX, set: setCropW },
                  { id: "ch", label: "Crop height (%)", val: cropH, max: 100 - cropY, set: setCropH },
                ].map((c) => (
                  <div key={c.id}>
                    <div className="flex justify-between text-xs font-semibold text-[var(--color-navy)]">
                      <label htmlFor={c.id}>{c.label}</label>
                      <span>{c.val}%</span>
                    </div>
                    <input
                      id={c.id}
                      type="range"
                      min={0}
                      max={Math.max(5, c.max)}
                      value={c.val}
                      onChange={(e) => c.set(Number(e.target.value))}
                      className="mt-1 w-full accent-[var(--color-electric-blue)]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {mode === "rotate-image" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {cropPreviewUrl && files.length === 1 && (
                <div className="flex items-center justify-center rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cropPreviewUrl}
                    alt="Rotate and flip preview"
                    className="max-h-72 w-auto rounded-[6px] border border-[var(--color-border-soft)] bg-white object-contain wh-transition"
                    style={{
                      transform: `rotate(${rotateDeg}deg) scaleX(${flipX ? -1 : 1}) scaleY(${flipY ? -1 : 1})`,
                    }}
                  />
                </div>
              )}

              <div className="space-y-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5">
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setRotateDeg((d) => (d + 270) % 360)}>
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Rotate 90° Left</span>
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setRotateDeg((d) => (d + 90) % 360)}>
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Rotate 90° Right</span>
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setRotateDeg((d) => (d + 180) % 360)}>
                    <span>180°</span>
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={flipX ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => setFlipX((v) => !v)}
                  >
                    <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Flip Horizontal</span>
                  </Button>
                  <Button
                    variant={flipY ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => setFlipY((v) => !v)}
                  >
                    <FlipVertical2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Flip Vertical</span>
                  </Button>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-[var(--color-navy)]">
                    <label htmlFor="rot-angle">Custom Angle ({rotateDeg}°)</label>
                    <span>{rotateDeg}°</span>
                  </div>
                  <input
                    id="rot-angle"
                    type="range"
                    min={0}
                    max={359}
                    step={1}
                    value={rotateDeg}
                    onChange={(e) => setRotateDeg(Number(e.target.value))}
                    className="wh-range mt-1.5 w-full"
                  />
                </div>

                <OptionCards
                  legend="Output Format"
                  columns={3}
                  mobileColumns={3}
                  value={outFormat}
                  onChange={(val) => setOutFormat(val)}
                  options={[
                    { value: "image/png", label: "PNG", hint: "Lossless sharp" },
                    { value: "image/jpeg", label: "JPG", hint: "Compact photo" },
                    { value: "image/webp", label: "WebP", hint: "Modern web" },
                  ]}
                />
              </div>
            </div>
          )}

          {mode === "remove-background" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="flex flex-col items-center justify-center gap-2 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
                <div
                  ref={bgPreviewBoxRef}
                  onPointerDown={(e) => {
                    if (bgBrushTool === "none" || !bgPreviewBoxRef.current) return;
                    setIsBgPainting(true);
                    const rect = bgPreviewBoxRef.current.getBoundingClientRect();
                    const xPct = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                    const yPct = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
                    setBgBrushStrokes((prev) => [
                      ...prev,
                      { xPct, yPct, rPct: bgBrushSizePct, action: bgBrushTool },
                    ]);
                  }}
                  onPointerMove={(e) => {
                    if (!isBgPainting || bgBrushTool === "none" || !bgPreviewBoxRef.current) return;
                    const rect = bgPreviewBoxRef.current.getBoundingClientRect();
                    const xPct = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                    const yPct = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
                    setBgBrushStrokes((prev) => [
                      ...prev,
                      { xPct, yPct, rPct: bgBrushSizePct, action: bgBrushTool },
                    ]);
                  }}
                  onPointerUp={() => setIsBgPainting(false)}
                  onPointerLeave={() => setIsBgPainting(false)}
                  className={`flex min-h-[240px] w-full items-center justify-center overflow-hidden rounded-[8px] border border-[var(--color-border-soft)] p-3 select-none ${
                    bgBrushTool !== "none" ? "touch-none cursor-crosshair" : ""
                  }`}
                  style={
                    bgFill === "transparent" && !bgImageFile
                      ? {
                          backgroundImage:
                            "conic-gradient(#E5E7EB 90deg, #FFFFFF 90deg 180deg, #E5E7EB 180deg 270deg, #FFFFFF 270deg)",
                          backgroundSize: "16px 16px",
                        }
                      : { backgroundColor: bgFill === "transparent" ? "#FFFFFF" : bgFill }
                  }
                >
                  {bgPreviewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={bgPreviewUrl}
                      alt="Background removed preview"
                      draggable={false}
                      className="max-h-80 w-auto object-contain pointer-events-none"
                    />
                  ) : (
                    <span className="text-xs font-medium text-[var(--color-text-muted)]">
                      {bgStatusText}
                    </span>
                  )}
                </div>

                {/* Live AI detection + Touch-up Brush Bar */}
                {bgCutoutCache && bgCutoutCache.key === bgFileKey && (
                  <div className="w-full space-y-2 text-center">
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-[var(--color-royal-blue)]">
                        {bgCutoutCache.data.faces.length > 0
                          ? `✓ Face auto-detected & protected (${bgCutoutCache.data.faces.length})`
                          : bgCutoutCache.data.engineLabel}
                      </p>
                      <p className="text-[11px] text-[var(--color-text-muted)]">
                        {bgCutoutCache.data.engineLabel} · Removed ~
                        {bgRemovedLivePct ?? bgCutoutCache.data.removedPercent}%
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                      <Button
                        variant={bgBrushTool === "keep" ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => setBgBrushTool((t) => (t === "keep" ? "none" : "keep"))}
                      >
                        Restore Subject Brush
                      </Button>
                      <Button
                        variant={bgBrushTool === "erase" ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => setBgBrushTool((t) => (t === "erase" ? "none" : "erase"))}
                      >
                        Erase Spot Brush
                      </Button>
                      {bgBrushStrokes.length > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setBgBrushStrokes([])}
                        >
                          Reset Brush
                        </Button>
                      )}
                    </div>
                    {bgBrushTool !== "none" && (
                      <div className="mx-auto max-w-[220px] pt-1">
                        <label htmlFor="bg-brush-r" className="block text-[11px] text-[var(--color-text-muted)]">
                          Brush size ({Math.round(bgBrushSizePct * 100)}%) — drag on preview above
                        </label>
                        <input
                          id="bg-brush-r"
                          type="range"
                          min={0.015}
                          max={0.1}
                          step={0.005}
                          value={bgBrushSizePct}
                          onChange={(e) => setBgBrushSizePct(Number(e.target.value))}
                          className="wh-range mt-1 w-full"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5">
                <OptionCards
                  legend="AI Cutout Engine"
                  columns={3}
                  mobileColumns={1}
                  value={bgMode}
                  onChange={(val) => {
                    setBgMode(val);
                    if (val === "document") setBgRemoveHoles(true);
                  }}
                  options={[
                    { value: "auto", label: "Auto AI + Face Lock", hint: "Highest accuracy (All photos)" },
                    { value: "portrait", label: "Portrait AI (Instant)", hint: "Offline face & person cutout" },
                    { value: "document", label: "White Paper / Ink", hint: "Logos & signatures" },
                  ]}
                />

                <div>
                  <div className="flex justify-between text-xs font-semibold text-[var(--color-navy)]">
                    <label htmlFor="bg-sens">Sensitivity</label>
                    <span>{bgSensitivity}%</span>
                  </div>
                  <input
                    id="bg-sens"
                    type="range"
                    min={10}
                    max={90}
                    step={2}
                    value={bgSensitivity}
                    onChange={(e) => setBgSensitivity(Number(e.target.value))}
                    className="wh-range mt-1.5 w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-[var(--color-navy)]">
                    <label htmlFor="bg-feather">Edge Smoothness</label>
                    <span>{bgFeather} px</span>
                  </div>
                  <input
                    id="bg-feather"
                    type="range"
                    min={0}
                    max={4}
                    step={0.5}
                    value={bgFeather}
                    onChange={(e) => setBgFeather(Number(e.target.value))}
                    className="wh-range mt-1.5 w-full"
                  />
                </div>

                {bgMode !== "document" && (
                  <label className="flex items-center gap-2 text-xs font-semibold text-[var(--color-navy)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bgRemoveHoles}
                      onChange={(e) => setBgRemoveHoles(e.target.checked)}
                      className="h-4 w-4 accent-[var(--color-electric-blue)]"
                    />
                    <span>Also remove inner background holes (letters & gaps)</span>
                  </label>
                )}

                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-[var(--color-navy)]">
                    Replacement Background
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { label: "Transparent", val: "transparent" },
                      { label: "White", val: "#FFFFFF" },
                      { label: "Passport Blue", val: "#DBEAFE" },
                      { label: "Studio Gray", val: "#E2E8F0" },
                      { label: "Dark Slate", val: "#0F172A" },
                    ].map((preset) => (
                      <Button
                        key={preset.val}
                        variant={!bgImageFile && bgFill === preset.val ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => {
                          setBgImageFile(null);
                          setBgFill(preset.val);
                          if (preset.val === "transparent" && outFormat === "image/jpeg") {
                            setOutFormat("image/png");
                          }
                        }}
                      >
                        {preset.label}
                      </Button>
                    ))}
                    <label className="flex items-center gap-1.5 rounded-[8px] border border-[var(--color-border-soft)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--color-navy)] cursor-pointer">
                      <span>Custom</span>
                      <input
                        type="color"
                        value={bgFill === "transparent" ? "#FFFFFF" : bgFill}
                        onChange={(e) => {
                          setBgImageFile(null);
                          setBgFill(e.target.value);
                        }}
                        aria-label="Custom background color"
                        className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
                      />
                    </label>
                  </div>

                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-navy)] hover:border-[var(--color-electric-blue)] cursor-pointer">
                      <span>{bgImageFile ? `Photo: ${bgImageFile.name}` : "Upload Background Photo"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const picked = e.target.files?.[0] ?? null;
                          if (picked) setBgImageFile(picked);
                        }}
                        className="sr-only"
                      />
                    </label>
                    {bgImageFile && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setBgImageFile(null)}
                      >
                        Clear photo
                      </Button>
                    )}
                  </div>
                </div>

                <OptionCards
                  legend="Output Format"
                  columns={3}
                  mobileColumns={3}
                  value={outFormat}
                  onChange={(val) => setOutFormat(val)}
                  options={[
                    { value: "image/png", label: "PNG", hint: "Lossless transparent" },
                    { value: "image/webp", label: "WebP", hint: "Compact transparent" },
                    { value: "image/jpeg", label: "JPG", hint: "Solid background" },
                  ]}
                />
              </div>
            </div>
          )}

          {busy && <ProgressBar value={progress} label={`Processing ${tool.name}...`} />}
          {error && <ErrorState message={error} onRetry={() => setError(null)} retryLabel="Dismiss" />}

          <Button
            variant="primary"
            size="lg"
            isLoading={busy}
            disabled={busy}
            onClick={() => void runAction()}
            className="w-full sm:w-auto"
          >
            {tool.name}
          </Button>
        </div>
      )}
    </div>
  );
}
