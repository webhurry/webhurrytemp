"use client";

import React, { useEffect, useRef, useState } from "react";
import { Eraser, Square, Trash2, Undo2 } from "lucide-react";
import type { ToolDefinition } from "@/lib/tool-types";
import { loadImageElementFromFile, type OutputImageFormat } from "@/lib/processors/image-core";
import { renderPdfPageToDataUrl } from "@/lib/processors/pdf-render";
import {
  removeImageWatermark,
  removePdfWatermarks,
  type WatermarkBrushPoint,
  type WatermarkMaskRegion,
} from "@/lib/processors/watermark-remove";
import { stripExtension } from "@/lib/utils";
import { UploadDropzone } from "@/components/tools/UploadDropzone";
import { OptionCards } from "@/components/ui/OptionCards";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ErrorState } from "@/components/ui/ErrorState";
import { useToast } from "@/components/ui/Toast";
import { trackToolEvent } from "@/lib/analytics";
import { SharedResultBar, type ProcessedOutput } from "./SharedResultBar";

export function WatermarkRemoveWorkspace({ tool }: { tool: ToolDefinition }) {
  const { pushToast } = useToast();

  const [file, setFile] = useState<File | null>(null);
  const [isPdf, setIsPdf] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedOutput | null>(null);

  // Interactive mask drawing
  const [drawTool, setDrawTool] = useState<"box" | "brush">("box");
  const [boxes, setBoxes] = useState<WatermarkMaskRegion[]>([]);
  const [brush, setBrush] = useState<WatermarkBrushPoint[]>([]);
  const [brushSizePct, setBrushSizePct] = useState(0.035);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);
  const [isPainting, setIsPainting] = useState(false);

  // PDF + Scan Cleanup options
  const [stripAnnotations, setStripAnnotations] = useState(true);
  const [cleanPalePaper, setCleanPalePaper] = useState(false);
  const [paperStrength, setPaperStrength] = useState(55);
  const [outputFormat, setOutputFormat] = useState<OutputImageFormat>("image/png");

  const surfaceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (previewSrc && previewSrc.startsWith("blob:")) {
        URL.revokeObjectURL(previewSrc);
      }
    };
  }, [previewSrc]);

  const resetAll = () => {
    if (previewSrc && previewSrc.startsWith("blob:")) {
      URL.revokeObjectURL(previewSrc);
    }
    setFile(null);
    setIsPdf(false);
    setPreviewSrc(null);
    setBoxes([]);
    setBrush([]);
    setDragStart(null);
    setDragCurrent(null);
    setResult(null);
    setError(null);
    setProgress(undefined);
  };

  const handleFileAccepted = async (accepted: File[]) => {
    const picked = accepted[0];
    if (!picked) return;
    setError(null);
    setResult(null);
    setBoxes([]);
    setBrush([]);
    setFile(picked);

    const pdfMode =
      picked.type === "application/pdf" || picked.name.toLowerCase().endsWith(".pdf");
    setIsPdf(pdfMode);

    try {
      if (pdfMode) {
        const bytes = new Uint8Array(await picked.arrayBuffer());
        const rendered = await renderPdfPageToDataUrl(bytes, 0, 1.1);
        setPreviewSrc(rendered.dataUrl);
      } else {
        const loaded = await loadImageElementFromFile(picked);
        loaded.cleanup();
        setPreviewSrc(URL.createObjectURL(picked));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not render preview for this file.");
    }
  };

  const getRelativePoint = (e: React.PointerEvent) => {
    const el = surfaceRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    const pt = getRelativePoint(e);
    if (drawTool === "box" || isPdf) {
      setDragStart(pt);
      setDragCurrent(pt);
    } else {
      setIsPainting(true);
      setBrush((prev) => [...prev, { xPct: pt.x, yPct: pt.y, rPct: brushSizePct }]);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const pt = getRelativePoint(e);
    if ((drawTool === "box" || isPdf) && dragStart) {
      setDragCurrent(pt);
    } else if (isPainting && drawTool === "brush" && !isPdf) {
      setBrush((prev) => [...prev, { xPct: pt.x, yPct: pt.y, rPct: brushSizePct }]);
    }
  };

  const handlePointerUp = () => {
    if ((drawTool === "box" || isPdf) && dragStart && dragCurrent) {
      const xPct = Math.min(dragStart.x, dragCurrent.x);
      const yPct = Math.min(dragStart.y, dragCurrent.y);
      const wPct = Math.abs(dragCurrent.x - dragStart.x);
      const hPct = Math.abs(dragCurrent.y - dragStart.y);
      if (wPct > 0.015 && hPct > 0.015) {
        setBoxes((prev) => [...prev, { xPct, yPct, wPct, hPct }]);
      }
      setDragStart(null);
      setDragCurrent(null);
    }
    setIsPainting(false);
  };

  const runAction = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setProgress(15);
    const startedAt = performance.now();

    try {
      const baseName = stripExtension(file.name);
      if (isPdf) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const out = await removePdfWatermarks(bytes, {
          stripAnnotations,
          cleanPalePaper,
          paperStrength,
          boxes,
          onProgress: setProgress,
        });
        setResult({
          blob: new Blob([new Uint8Array(out.bytes)], { type: "application/pdf" }),
          filename: `${baseName}-cleaned.pdf`,
          beforeBytes: file.size,
          pageCount: out.pageCount,
          note:
            out.removedAnnotations > 0
              ? `Stripped ${out.removedAnnotations} PDF watermark/stamp annotation(s)${
                  cleanPalePaper || boxes.length > 0 ? " and cleaned marked page regions." : "."
                }`
              : cleanPalePaper || boxes.length > 0
              ? `Cleaned ${boxes.length} marked region(s) across ${out.pageCount} page(s).`
              : "PDF processed cleanly. Draw a box or enable pale paper cleanup to clean embedded graphic watermarks.",
          durationMs: performance.now() - startedAt,
        });
      } else {
        if (boxes.length === 0 && brush.length === 0 && !cleanPalePaper) {
          throw new Error(
            "Draw a rectangle or brush stroke over the watermark (or enable Pale Paper Cleanup) first."
          );
        }
        const res = await removeImageWatermark(file, {
          boxes,
          brush,
          cleanPalePaper,
          paperStrength,
          outputFormat,
        });
        const ext =
          outputFormat === "image/png" ? "png" : outputFormat === "image/webp" ? "webp" : "jpg";
        setResult({
          blob: res.blob,
          filename: `${baseName}-cleaned.${ext}`,
          beforeBytes: file.size,
          note: `Inpainted ${boxes.length} box(es) cleanly on-device (${res.width} × ${res.height} px).`,
          durationMs: performance.now() - startedAt,
        });
      }

      setProgress(100);
      trackToolEvent("tool_completed", { tool_slug: tool.slug, category: tool.category });
      pushToast({
        tone: "success",
        title: "Watermark cleanup complete",
        description: "Processed privately inside your browser.",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not clean watermark.");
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
          label="Select PDF or Image to clean watermark"
          onFilesAccepted={(accepted) => void handleFileAccepted(accepted)}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[var(--color-navy)]">
              {file.name} ({isPdf ? "PDF Document" : "Image"})
            </h2>
            <Button variant="ghost" size="sm" onClick={resetAll}>
              Change file
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Interactive Mask Canvas */}
            <div className="lg:col-span-7 flex flex-col items-center gap-2 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
              <p className="text-xs font-medium text-[var(--color-text-muted)]">
                Drag a rectangle or brush directly over the watermark area to remove it:
              </p>

              <div
                ref={surfaceRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className="relative inline-block max-w-full overflow-hidden rounded-[8px] border border-[var(--color-border-soft)] bg-white touch-none select-none cursor-crosshair"
              >
                {previewSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewSrc}
                    alt="Watermark removal canvas preview"
                    draggable={false}
                    className="max-h-[420px] w-auto block pointer-events-none"
                  />
                ) : (
                  <div className="flex h-64 w-64 items-center justify-center text-xs text-[var(--color-text-muted)]">
                    Loading preview...
                  </div>
                )}

                {boxes.map((b, idx) => (
                  <div
                    key={idx}
                    aria-hidden="true"
                    className="pointer-events-none absolute border-2 border-[#EF4444] bg-[#EF4444]/25"
                    style={{
                      left: `${b.xPct * 100}%`,
                      top: `${b.yPct * 100}%`,
                      width: `${b.wPct * 100}%`,
                      height: `${b.hPct * 100}%`,
                    }}
                  />
                ))}

                {dragStart && dragCurrent && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute border-2 border-dashed border-[#073BFA] bg-[#073BFA]/20"
                    style={{
                      left: `${Math.min(dragStart.x, dragCurrent.x) * 100}%`,
                      top: `${Math.min(dragStart.y, dragCurrent.y) * 100}%`,
                      width: `${Math.abs(dragCurrent.x - dragStart.x) * 100}%`,
                      height: `${Math.abs(dragCurrent.y - dragStart.y) * 100}%`,
                    }}
                  />
                )}

                {brush.map((pt, idx) => (
                  <div
                    key={idx}
                    aria-hidden="true"
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#EF4444]/40"
                    style={{
                      left: `${pt.xPct * 100}%`,
                      top: `${pt.yPct * 100}%`,
                      width: `${pt.rPct * 200}%`,
                      height: `${pt.rPct * 200}%`,
                    }}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {!isPdf && (
                  <>
                    <Button
                      variant={drawTool === "box" ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => setDrawTool("box")}
                    >
                      <Square className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Box Select</span>
                    </Button>
                    <Button
                      variant={drawTool === "brush" ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => setDrawTool("brush")}
                    >
                      <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Brush</span>
                    </Button>
                  </>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={boxes.length === 0 && brush.length === 0}
                  onClick={() => {
                    if (drawTool === "brush" && brush.length > 0) {
                      setBrush((prev) => prev.slice(0, -1));
                    } else if (boxes.length > 0) {
                      setBoxes((prev) => prev.slice(0, -1));
                    }
                  }}
                >
                  <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Undo</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={boxes.length === 0 && brush.length === 0}
                  onClick={() => {
                    setBoxes([]);
                    setBrush([]);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear Masks</span>
                </Button>
              </div>
            </div>

            {/* Settings Column */}
            <div className="lg:col-span-5 space-y-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5">
              {!isPdf && drawTool === "brush" && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-[var(--color-navy)]">
                    <label htmlFor="wm-brush-sz">Brush Size</label>
                    <span>{Math.round(brushSizePct * 100)}%</span>
                  </div>
                  <input
                    id="wm-brush-sz"
                    type="range"
                    min={0.015}
                    max={0.12}
                    step={0.005}
                    value={brushSizePct}
                    onChange={(e) => setBrushSizePct(Number(e.target.value))}
                    className="wh-range mt-1.5 w-full"
                  />
                </div>
              )}

              {isPdf && (
                <label className="flex items-start gap-2.5 rounded-[10px] border border-[var(--color-border-soft)] bg-white p-3.5 text-xs font-semibold text-[var(--color-navy)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={stripAnnotations}
                    onChange={(e) => setStripAnnotations(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--color-electric-blue)]"
                  />
                  <span>
                    Strip PDF Watermark &amp; Stamp Annotations (preserves sharp vector text)
                  </span>
                </label>
              )}

              <div className="rounded-[10px] border border-[var(--color-border-soft)] bg-white p-3.5 space-y-3">
                <label className="flex items-start gap-2.5 text-xs font-semibold text-[var(--color-navy)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cleanPalePaper}
                    onChange={(e) => setCleanPalePaper(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--color-electric-blue)]"
                  />
                  <div>
                    <div>Auto-Clean Faint / Gray Watermarks on White Paper</div>
                    <div className="mt-0.5 font-normal text-[var(--color-text-muted)]">
                      Best for light gray diagonal watermarks behind dark printed text.
                    </div>
                  </div>
                </label>

                {cleanPalePaper && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-[var(--color-navy)]">
                      <label htmlFor="wm-paper-str">Cleanup Strength</label>
                      <span>{paperStrength}%</span>
                    </div>
                    <input
                      id="wm-paper-str"
                      type="range"
                      min={15}
                      max={85}
                      step={5}
                      value={paperStrength}
                      onChange={(e) => setPaperStrength(Number(e.target.value))}
                      className="wh-range mt-1.5 w-full"
                    />
                  </div>
                )}
              </div>

              {!isPdf && (
                <OptionCards
                  legend="Output Format"
                  columns={3}
                  mobileColumns={3}
                  value={outputFormat}
                  onChange={(val) => setOutputFormat(val)}
                  options={[
                    { value: "image/png", label: "PNG", hint: "Lossless sharp" },
                    { value: "image/webp", label: "WebP", hint: "Modern compact" },
                    { value: "image/jpeg", label: "JPG", hint: "Small photo file" },
                  ]}
                />
              )}

              <p className="text-xs text-[var(--color-text-muted)]">
                Tip: Paint or box-select logos, corner timestamps, or repeated bands cleanly.
              </p>
            </div>
          </div>

          {busy && <ProgressBar value={progress} label="Cleaning marked watermark regions..." />}
          {error && <ErrorState message={error} onRetry={() => setError(null)} retryLabel="Dismiss" />}

          <Button
            variant="primary"
            size="lg"
            isLoading={busy}
            disabled={busy}
            onClick={() => void runAction()}
            className="w-full sm:w-auto"
          >
            Remove Watermark
          </Button>
        </div>
      )}
    </div>
  );
}
