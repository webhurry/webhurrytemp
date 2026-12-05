"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  RotateCw,
  Trash2,
} from "lucide-react";
import type { ToolDefinition } from "@/lib/tool-types";
import { parsePageRanges } from "@/lib/processors/pdf-core";
import {
  compressPdfWithPreset,
  getPdfInfoAndThumbnails,
  prewarmPdfJsWorker,
  reducePdfToTargetKb,
  renderPdfPageToDataUrl,
  repairPdfBestEffortWithSalvage,
  type PdfPageThumbnail,
} from "@/lib/processors/pdf-render";
import { mergePdfsInWorker, runPdfWorkerJob } from "@/lib/workers/run-pdf-worker";
import { createZipBlob } from "@/lib/processors/zip-core";
import { stripExtension, cn } from "@/lib/utils";
import { UploadDropzone } from "@/components/tools/UploadDropzone";
import { FileList, type ManagedFileItem } from "@/components/tools/FileList";
import { MergePreviewGrid } from "@/components/tools/MergePreviewGrid";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ErrorState } from "@/components/ui/ErrorState";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/Tabs";
import { useToast } from "@/components/ui/Toast";
import { trackToolEvent } from "@/lib/analytics";
import { SharedResultBar, type ProcessedOutput } from "./SharedResultBar";

export function PdfOrganizeWorkspace({ tool }: { tool: ToolDefinition }) {
  const { pushToast } = useToast();
  const mode = tool.interactionMode;

  const [files, setFiles] = useState<ManagedFileItem[]>([]);
  const [mergeRotations, setMergeRotations] = useState<Record<string, number>>({});
  const [thumbnails, setThumbnails] = useState<PdfPageThumbnail[]>([]);
  const [pageCount, setPageCount] = useState<number>(0);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedOutput | null>(null);

  // Split state
  const [splitMode, setSplitMode] = useState<"ranges" | "interval" | "every">("ranges");
  const [splitRanges, setSplitRanges] = useState("1-2, 3-4");
  const [splitInterval, setSplitInterval] = useState(2);

  // Compress state
  const [compressPreset, setCompressPreset] = useState<
    "extreme" | "recommended" | "less"
  >("recommended");
  const [useCustomTargetKb, setUseCustomTargetKb] = useState(false);
  const [targetKb, setTargetKb] = useState(100);

  // Rotate / Reorder / Delete / Extract / Duplicate page selection state
  const [pageRotations, setPageRotations] = useState<Record<number, number>>({});
  const [pageOrder, setPageOrder] = useState<number[]>([]);
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [rangeInput, setRangeInput] = useState("");
  const [extractSeparate, setExtractSeparate] = useState(false);
  const [duplicateCopies, setDuplicateCopies] = useState(1);
  const [duplicatePlacement, setDuplicatePlacement] = useState<"inline" | "end">("inline");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  // Crop & Rotate state
  const [cropPreview, setCropPreview] = useState<{ dataUrl: string; widthPt: number; heightPt: number } | null>(null);
  const [cropRotateDeg, setCropRotateDeg] = useState(0);
  const [cropTop, setCropTop] = useState(5);
  const [cropRight, setCropRight] = useState(5);
  const [cropBottom, setCropBottom] = useState(5);
  const [cropLeft, setCropLeft] = useState(5);
  const [cropScope, setCropScope] = useState<"all" | "first">("all");

  // Resize state
  const [targetSize, setTargetSize] = useState<"A4" | "Letter" | "Legal" | "A3" | "A5">("A4");
  const [targetOrientation, setTargetOrientation] = useState<"portrait" | "landscape">("portrait");

  // Page numbers state
  const [numPosition, setNumPosition] = useState<
    "bottom-center" | "bottom-right" | "bottom-left" | "top-center" | "top-right"
  >("bottom-center");
  const [numFormat, setNumFormat] = useState<"number" | "page-n" | "page-n-of-total">("page-n-of-total");
  const [numStartFromPage, setNumStartFromPage] = useState(1);
  const [numStartNumber, setNumStartNumber] = useState(1);
  const [numFontSize, setNumFontSize] = useState(11);

  // Watermark state
  const [wmType, setWmType] = useState<"text" | "image">("text");
  const [wmText, setWmText] = useState("CONFIDENTIAL");
  const [wmImageFile, setWmImageFile] = useState<File | null>(null);
  const [wmOpacity, setWmOpacity] = useState(0.28);
  const [wmAngle, setWmAngle] = useState(45);
  const [wmFontSize, setWmFontSize] = useState(42);
  const [wmTiled, setWmTiled] = useState(false);

  // Flatten state
  const [flattenMode, setFlattenMode] = useState<"forms" | "raster">("forms");

  const primaryFile = files[0]?.file ?? null;

  useEffect(() => {
    prewarmPdfJsWorker();
  }, []);

  const needsThumbnails = useMemo(
    () =>
      [
        "rotate-pdf",
        "reorder-pdf",
        "delete-pdf-pages",
        "extract-pdf-pages",
        "duplicate-pdf-pages",
      ].includes(mode),
    [mode]
  );

  const resetAll = () => {
    setFiles([]);
    setMergeRotations({});
    setThumbnails([]);
    setPageCount(0);
    setPageRotations({});
    setPageOrder([]);
    setSelectedPages([]);
    setRangeInput("");
    setCropRotateDeg(0);
    setCropPreview(null);
    setResult(null);
    setError(null);
    setProgress(undefined);
  };

  const handleFilesAccepted = async (accepted: File[]) => {
    setError(null);
    setResult(null);

    if (tool.multipleFiles) {
      const nextItems: ManagedFileItem[] = accepted.map((file, idx) => ({
        id: `${Date.now()}-${idx}-${file.name}`,
        file,
      }));
      setFiles((prev) => [...prev, ...nextItems]);
      return;
    }

    const file = accepted[0];
    setFiles([{ id: `${Date.now()}-${file.name}`, file }]);
    if (mode === "compress-pdf") {
      const fileKb = Math.max(15, Math.round(file.size / 1024));
      setTargetKb(Math.max(10, Math.round(fileKb * 0.4)));
    }
    setPageRotations({});
    setSelectedPages([]);
    setPageOrder([]);
    setThumbnails([]);
    setCropPreview(null);

    if (needsThumbnails || mode === "split-pdf" || mode === "crop-pdf") {
      setLoadingPreview(true);
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (mode === "crop-pdf") {
          const preview = await renderPdfPageToDataUrl(bytes, 0, 1.1);
          setCropPreview({
            dataUrl: preview.dataUrl,
            widthPt: preview.widthPt,
            heightPt: preview.heightPt,
          });
          const info = await getPdfInfoAndThumbnails(bytes, 1, 0.2);
          setPageCount(info.pageCount);
        } else {
          const maxThumbs = mode === "split-pdf" ? 1 : 36;
          const thumbScale = mode === "split-pdf" ? 0.15 : 0.38;
          const info = await getPdfInfoAndThumbnails(bytes, maxThumbs, thumbScale);
          setPageCount(info.pageCount);
          setThumbnails(info.thumbnails);
          setPageOrder(Array.from({ length: info.pageCount }, (_, i) => i));
          if (mode === "split-pdf") {
            if (info.pageCount <= 1) {
              setSplitRanges("1");
            } else {
              const mid = Math.ceil(info.pageCount / 2);
              setSplitRanges(`1-${mid}, ${mid + 1}-${info.pageCount}`);
            }
          }
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not read PDF pages. The file may be encrypted or damaged."
        );
      } finally {
        setLoadingPreview(false);
      }
    }
  };

  const handleRangeInputChange = (nextValue: string) => {
    setRangeInput(nextValue);
    if (!nextValue.trim() || pageCount <= 0) return;
    try {
      const indices = parsePageRanges(nextValue, pageCount);
      setSelectedPages(indices);
    } catch {
      // ignore partial typing
    }
  };

  const togglePageSelection = (pageIdx: number) => {
    setSelectedPages((prev) =>
      prev.includes(pageIdx) ? prev.filter((p) => p !== pageIdx) : [...prev, pageIdx]
    );
  };

  const runAction = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setError(null);
    setProgress(10);

    const startedAt = performance.now();
    try {
      const beforeBytes = files.reduce((sum, item) => sum + item.file.size, 0);
      const baseName = stripExtension(files[0].file.name);
      const elapsed = () => performance.now() - startedAt;

      if (mode === "merge-pdf") {
        const buffers = await Promise.all(
          files.map(async (item) => new Uint8Array(await item.file.arrayBuffer()))
        );
        const fileRots = files.map((item) => mergeRotations[item.id] ?? 0);
        setProgress(45);
        const merged = await mergePdfsInWorker(buffers, fileRots);
        setResult({
          blob: new Blob([new Uint8Array(merged.bytes)], { type: "application/pdf" }),
          filename: "webhurry-merged.pdf",
          beforeBytes,
          pageCount: merged.pageCount,
          durationMs: elapsed(),
        });
      } else if (mode === "split-pdf" && primaryFile) {
        const buf = await primaryFile.arrayBuffer();
        const res = await runPdfWorkerJob({
          type: "split",
          buffer: buf,
          options: { mode: splitMode, ranges: splitRanges, interval: splitInterval },
        });
        const parts = res.multiBytes ?? [];
        setProgress(80);
        if (parts.length === 1) {
          setResult({
            blob: new Blob([new Uint8Array(parts[0].bytes)], { type: "application/pdf" }),
            filename: `${baseName}-${parts[0].nameSuffix}.pdf`,
            beforeBytes,
            pageCount: parts[0].pageCount,
            durationMs: elapsed(),
          });
        } else {
          const zip = await createZipBlob(
            parts.map((part) => ({
              filename: `${baseName}-${part.nameSuffix}.pdf`,
              data: part.bytes,
            }))
          );
          setResult({
            blob: zip,
            filename: `${baseName}-split.zip`,
            beforeBytes,
            note: `Split into ${parts.length} PDF files inside one ZIP archive.`,
            durationMs: elapsed(),
          });
        }
      } else if (mode === "compress-pdf" && primaryFile) {
        const bytes = new Uint8Array(await primaryFile.arrayBuffer());
        if (useCustomTargetKb) {
          const safeTargetKb = Math.max(10, targetKb);
          const targeted = await reducePdfToTargetKb(
            bytes,
            safeTargetKb,
            setProgress
          );
          setResult({
            blob: new Blob([new Uint8Array(targeted.bytes)], {
              type: "application/pdf",
            }),
            filename: `${baseName}-compressed.pdf`,
            beforeBytes,
            note: targeted.reachedTarget
              ? `Compressed cleanly to meet your ≤ ${safeTargetKb} KB target.`
              : `Compressed to the smallest readable size (${Math.max(1, Math.round(targeted.bytes.length / 1024))} KB) while keeping pages legible.`,
            durationMs: elapsed(),
          });
        } else {
          const compressed = await compressPdfWithPreset(
            bytes,
            compressPreset,
            setProgress
          );
          setResult({
            blob: new Blob([new Uint8Array(compressed.bytes)], {
              type: "application/pdf",
            }),
            filename: `${baseName}-compressed.pdf`,
            beforeBytes,
            note: compressed.note,
            durationMs: elapsed(),
          });
        }
      } else if (mode === "rotate-pdf" && primaryFile) {
        const res = await runPdfWorkerJob({
          type: "rotate",
          buffer: await primaryFile.arrayBuffer(),
          rotations: pageRotations,
        });
        setResult({
          blob: new Blob([new Uint8Array(res.bytes!)], { type: "application/pdf" }),
          filename: `${baseName}-rotated.pdf`,
          beforeBytes,
          pageCount,
          durationMs: elapsed(),
        });
      } else if (mode === "reorder-pdf" && primaryFile) {
        const res = await runPdfWorkerJob({
          type: "reorder",
          buffer: await primaryFile.arrayBuffer(),
          newOrderIndices: pageOrder,
        });
        setResult({
          blob: new Blob([new Uint8Array(res.bytes!)], { type: "application/pdf" }),
          filename: `${baseName}-reordered.pdf`,
          beforeBytes,
          pageCount: pageOrder.length,
          durationMs: elapsed(),
        });
      } else if (mode === "delete-pdf-pages" && primaryFile) {
        const res = await runPdfWorkerJob({
          type: "delete",
          buffer: await primaryFile.arrayBuffer(),
          indicesToDelete: selectedPages,
        });
        setResult({
          blob: new Blob([new Uint8Array(res.bytes!)], { type: "application/pdf" }),
          filename: `${baseName}-trimmed.pdf`,
          beforeBytes,
          pageCount: pageCount - selectedPages.length,
          durationMs: elapsed(),
        });
      } else if (mode === "extract-pdf-pages" && primaryFile) {
        const sorted = [...selectedPages].sort((a, b) => a - b);
        const res = await runPdfWorkerJob({
          type: "extract",
          buffer: await primaryFile.arrayBuffer(),
          indicesToKeep: sorted,
          separate: extractSeparate,
        });
        const outputs = res.multiBytes ?? [];
        if (outputs.length === 1) {
          setResult({
            blob: new Blob([new Uint8Array(outputs[0].bytes)], { type: "application/pdf" }),
            filename: `${baseName}-extracted.pdf`,
            beforeBytes,
            pageCount: sorted.length,
            durationMs: elapsed(),
          });
        } else {
          const zip = await createZipBlob(
            outputs.map((item, i) => ({
              filename: `${baseName}-page-${sorted[i] + 1}.pdf`,
              data: item.bytes,
            }))
          );
          setResult({
            blob: zip,
            filename: `${baseName}-extracted.zip`,
            beforeBytes,
            note: `Extracted ${outputs.length} separate PDF pages into a ZIP.`,
            durationMs: elapsed(),
          });
        }
      } else if (mode === "duplicate-pdf-pages" && primaryFile) {
        const res = await runPdfWorkerJob({
          type: "duplicate",
          buffer: await primaryFile.arrayBuffer(),
          pageIndices: selectedPages,
          copies: duplicateCopies,
          placement: duplicatePlacement,
        });
        setResult({
          blob: new Blob([new Uint8Array(res.bytes!)], { type: "application/pdf" }),
          filename: `${baseName}-duplicated.pdf`,
          beforeBytes,
          pageCount: pageCount + selectedPages.length * duplicateCopies,
          durationMs: elapsed(),
        });
      } else if (mode === "crop-pdf" && primaryFile) {
        let workBuf = await primaryFile.arrayBuffer();
        if (cropRotateDeg !== 0) {
          const rotRes = await runPdfWorkerJob({
            type: "rotate",
            buffer: workBuf,
            rotations: cropRotateDeg,
          });
          workBuf = new Uint8Array(rotRes.bytes!).buffer;
        }
        const res = await runPdfWorkerJob({
          type: "crop",
          buffer: workBuf,
          marginsPercent: { top: cropTop, right: cropRight, bottom: cropBottom, left: cropLeft },
          pageIndices: cropScope === "first" ? [0] : undefined,
        });
        setResult({
          blob: new Blob([new Uint8Array(res.bytes!)], { type: "application/pdf" }),
          filename: `${baseName}-cropped.pdf`,
          beforeBytes,
          pageCount,
          durationMs: elapsed(),
        });
      } else if (mode === "resize-pdf" && primaryFile) {
        const res = await runPdfWorkerJob({
          type: "resize",
          buffer: await primaryFile.arrayBuffer(),
          targetSize,
          orientation: targetOrientation,
        });
        setResult({
          blob: new Blob([new Uint8Array(res.bytes!)], { type: "application/pdf" }),
          filename: `${baseName}-${targetSize.toLowerCase()}.pdf`,
          beforeBytes,
          durationMs: elapsed(),
        });
      } else if (mode === "add-page-numbers" && primaryFile) {
        const res = await runPdfWorkerJob({
          type: "page-numbers",
          buffer: await primaryFile.arrayBuffer(),
          options: {
            position: numPosition,
            format: numFormat,
            startFromPage: numStartFromPage,
            startNumber: numStartNumber,
            fontSize: numFontSize,
            margin: 24,
          },
        });
        setResult({
          blob: new Blob([new Uint8Array(res.bytes!)], { type: "application/pdf" }),
          filename: `${baseName}-numbered.pdf`,
          beforeBytes,
          durationMs: elapsed(),
        });
      } else if (mode === "add-watermark" && primaryFile) {
        let imgBytes: ArrayBuffer | undefined;
        let imgMime: "image/png" | "image/jpeg" | undefined;
        if (wmType === "image" && wmImageFile) {
          imgBytes = await wmImageFile.arrayBuffer();
          imgMime = wmImageFile.type === "image/png" ? "image/png" : "image/jpeg";
        }
        const res = await runPdfWorkerJob({
          type: "watermark",
          buffer: await primaryFile.arrayBuffer(),
          options: {
            type: wmType,
            text: wmText,
            imageBytes: imgBytes,
            imageMime: imgMime,
            opacity: wmOpacity,
            rotationDeg: wmAngle,
            fontSize: wmFontSize,
            tiled: wmTiled,
          },
        });
        setResult({
          blob: new Blob([new Uint8Array(res.bytes!)], { type: "application/pdf" }),
          filename: `${baseName}-watermarked.pdf`,
          beforeBytes,
          durationMs: elapsed(),
        });
      } else if (mode === "flatten-pdf" && primaryFile) {
        if (flattenMode === "forms") {
          const out = await runPdfWorkerJob({
            type: "flatten",
            buffer: await primaryFile.arrayBuffer(),
          });
          setResult({
            blob: new Blob([new Uint8Array(out.bytes!)], { type: "application/pdf" }),
            filename: `${baseName}-flattened.pdf`,
            beforeBytes,
            note:
              (out.flattenedFieldCount ?? 0) > 0
                ? `Locked ${out.flattenedFieldCount} interactive form field(s).`
                : "No fillable form boxes were found; re-saved document cleanly. Switch to Full Page Lock if you need notes or stamps saved as flat images.",
            durationMs: elapsed(),
          });
        } else {
          const bytes = new Uint8Array(await primaryFile.arrayBuffer());
          const raster = await compressPdfWithPreset(bytes, "less", setProgress);
          setResult({
            blob: new Blob([new Uint8Array(raster.bytes)], { type: "application/pdf" }),
            filename: `${baseName}-flattened.pdf`,
            beforeBytes,
            note: "All pages, annotations, and overlays have been flattened into non-editable page images.",
            durationMs: elapsed(),
          });
        }
      } else if (mode === "repair-pdf" && primaryFile) {
        const bytes = new Uint8Array(await primaryFile.arrayBuffer());
        const repaired = await repairPdfBestEffortWithSalvage(bytes, setProgress);
        setResult({
          blob: new Blob([new Uint8Array(repaired.bytes)], { type: "application/pdf" }),
          filename: `${baseName}-repaired.pdf`,
          beforeBytes,
          pageCount: repaired.pageCount,
          note:
            repaired.method === "structural"
              ? `Recovered ${repaired.pageCount} page(s) via lenient structural PDF re-indexing.`
              : `Structural load failed; salvaged ${repaired.pageCount} renderable page(s) via visual page recovery.`,
          durationMs: elapsed(),
        });
      }

      setProgress(100);
      trackToolEvent("tool_completed", { tool_slug: tool.slug, category: tool.category });
      pushToast({
        tone: "success",
        title: `${tool.name} complete`,
        description: "Your file was processed locally in your browser.",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Processing failed.";
      setError(msg);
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
          label={tool.multipleFiles ? "Select PDF files" : "Select PDF file"}
          onFilesAccepted={(accepted) => void handleFilesAccepted(accepted)}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[var(--color-navy)]">
                {tool.multipleFiles
                  ? `${files.length} file(s) selected`
                  : `${primaryFile?.name} ${pageCount > 0 ? `(${pageCount} pages)` : ""}`}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {tool.multipleFiles && (
                <label className="min-h-10 inline-flex items-center rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3.5 py-2 text-sm font-semibold text-[var(--color-royal-blue)] hover:bg-[var(--color-bg-light)] cursor-pointer">
                  + Add more PDFs
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    multiple
                    className="visually-hidden"
                    onChange={(e) => e.target.files && void handleFilesAccepted(Array.from(e.target.files))}
                  />
                </label>
              )}
              <Button variant="ghost" size="sm" onClick={resetAll}>
                Change file
              </Button>
            </div>
          </div>

          {tool.multipleFiles && mode === "merge-pdf" && (
            <MergePreviewGrid
              items={files}
              rotations={mergeRotations}
              onReorder={setFiles}
              onRotate={(id) =>
                setMergeRotations((prev) => ({
                  ...prev,
                  [id]: ((prev[id] ?? 0) + 90) % 360,
                }))
              }
              onRemove={(id) => {
                setFiles((prev) => prev.filter((item) => item.id !== id));
                setMergeRotations((prev) => {
                  const next = { ...prev };
                  delete next[id];
                  return next;
                });
              }}
            />
          )}

          {tool.multipleFiles && mode !== "merge-pdf" && (
            <FileList
              items={files}
              reorderable={true}
              onReorder={setFiles}
              onRemove={(id) => setFiles((prev) => prev.filter((item) => item.id !== id))}
            />
          )}

          {loadingPreview && <ProgressBar label="Rendering page thumbnails..." />}

          {/* Split PDF Controls */}
          {mode === "split-pdf" && (
            <div className="space-y-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5">
              <Tabs
                ariaLabel="Split mode"
                activeId={splitMode}
                onChange={setSplitMode}
                tabs={[
                  { id: "ranges", label: "Custom Ranges" },
                  { id: "interval", label: "Fixed Interval" },
                  { id: "every", label: "Every Page" },
                ]}
              />
              {splitMode === "ranges" && (
                <div>
                  <label htmlFor="split-ranges" className="block text-sm font-semibold text-[var(--color-navy)]">
                    Page ranges (comma-separated, creates one PDF per range)
                  </label>
                  <input
                    id="split-ranges"
                    type="text"
                    value={splitRanges}
                    onChange={(e) => setSplitRanges(e.target.value)}
                    placeholder="e.g. 1-3, 4-6"
                    className="mt-1.5 min-h-11 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-3 text-sm"
                  />
                </div>
              )}
              {splitMode === "interval" && (
                <div>
                  <label htmlFor="split-interval" className="block text-sm font-semibold text-[var(--color-navy)]">
                    Pages per split file
                  </label>
                  <input
                    id="split-interval"
                    type="number"
                    min={1}
                    max={Math.max(1, pageCount)}
                    value={splitInterval}
                    onChange={(e) => setSplitInterval(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1.5 min-h-11 w-36 rounded-[4px] border border-[var(--color-border-soft)] bg-white px-3 text-sm"
                  />
                </div>
              )}
              {splitMode === "every" && (
                <p className="text-sm text-[var(--color-text-muted)]">
                  Each of the {pageCount} page(s) will be exported as its own PDF inside a ZIP download.
                </p>
              )}
            </div>
          )}

          {/* Compress PDF Controls */}
          {mode === "compress-pdf" && (
            <div className="space-y-4">
              <fieldset className="space-y-2.5">
                <legend className="text-base font-bold text-[var(--color-navy)] mb-2">
                  Compression level
                </legend>
                <div className="grid grid-cols-1 gap-2.5">
                  {[
                    {
                      id: "extreme",
                      title: "Extreme compression",
                      desc: "Less quality, high compression",
                    },
                    {
                      id: "recommended",
                      title: "Recommended compression",
                      desc: "Good quality, good compression",
                    },
                    {
                      id: "less",
                      title: "Less compression",
                      desc: "High quality, less compression",
                    },
                  ].map((opt) => {
                    const isSelected =
                      !useCustomTargetKb && compressPreset === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-[12px] border p-4 wh-transition",
                          isSelected
                            ? "border-[var(--color-electric-blue)] bg-[var(--color-bg-light)] shadow-xs"
                            : "border-[var(--color-border-soft)] bg-white hover:bg-[var(--color-bg-light)]"
                        )}
                      >
                        <input
                          type="radio"
                          name="compress-preset"
                          value={opt.id}
                          checked={isSelected}
                          onChange={() => {
                            setUseCustomTargetKb(false);
                            setCompressPreset(opt.id as typeof compressPreset);
                          }}
                          className="h-4 w-4 accent-[var(--color-electric-blue)]"
                        />
                        <div>
                          <div className="text-sm font-semibold text-[var(--color-navy)]">
                            {opt.title}
                          </div>
                          <div className="text-xs text-[var(--color-text-muted)]">
                            {opt.desc}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div
                className={cn(
                  "rounded-[12px] border p-4 space-y-3 wh-transition",
                  useCustomTargetKb
                    ? "border-[var(--color-electric-blue)] bg-[var(--color-bg-light)]"
                    : "border-[var(--color-border-soft)] bg-white"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={useCustomTargetKb}
                      onChange={(e) => setUseCustomTargetKb(e.target.checked)}
                      className="h-4 w-4 accent-[var(--color-electric-blue)]"
                    />
                    <span className="text-sm font-semibold text-[var(--color-navy)]">
                      Set exact target size (KB)
                    </span>
                  </label>
                  <span className="text-xs text-[var(--color-text-muted)]">
                    Original:{" "}
                    {primaryFile
                      ? `${Math.max(1, Math.round(primaryFile.size / 1024))} KB`
                      : "Any PDF"}
                  </span>
                </div>

                {(() => {
                  const maxSliderKb = Math.max(
                    50,
                    primaryFile
                      ? Math.round(primaryFile.size / 1024)
                      : 1000
                  );
                  const sliderValue = Math.min(
                    maxSliderKb,
                    Math.max(10, targetKb)
                  );
                  return (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                      <input
                        type="range"
                        min={10}
                        max={maxSliderKb}
                        step={5}
                        value={sliderValue}
                        aria-label="Target file size in KB"
                        onChange={(e) => {
                          setUseCustomTargetKb(true);
                          setTargetKb(Number(e.target.value));
                        }}
                        className="wh-range flex-1"
                      />
                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="number"
                          min={10}
                          max={Math.max(100000, maxSliderKb)}
                          value={targetKb}
                          aria-label="Exact target KB"
                          onChange={(e) => {
                            setUseCustomTargetKb(true);
                            const nextVal = Number(e.target.value);
                            setTargetKb(
                              Number.isFinite(nextVal)
                                ? Math.max(10, Math.round(nextVal))
                                : 10
                            );
                          }}
                          className="w-24 rounded-lg border border-[var(--color-border-soft)] bg-white px-2.5 py-1.5 text-sm font-semibold text-[var(--color-navy)] text-right"
                        />
                        <span className="text-xs font-semibold text-[var(--color-text-muted)]">
                          KB
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* Rotate PDF Controls */}
          {mode === "rotate-pdf" && thumbnails.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const next: Record<number, number> = {};
                    for (let i = 0; i < pageCount; i++) {
                      next[i] = ((pageRotations[i] ?? 0) + 90) % 360;
                    }
                    setPageRotations(next);
                  }}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <RotateCw className="h-4 w-4" aria-hidden="true" />
                    <span>Rotate all +90°</span>
                  </span>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setPageRotations({})}>
                  Reset angles
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {thumbnails.map((thumb) => {
                  const angle = pageRotations[thumb.pageIndex] ?? 0;
                  return (
                    <div
                      key={thumb.pageIndex}
                      className="flex flex-col items-center rounded-[12px] border border-[var(--color-border-soft)] bg-white p-3 wh-shadow"
                    >
                      <div className="flex h-36 w-full items-center justify-center overflow-hidden rounded-[8px] bg-[var(--color-bg-light)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumb.dataUrl}
                          alt={`Page ${thumb.pageIndex + 1}`}
                          style={{ transform: `rotate(${angle}deg)` }}
                          className="max-h-32 max-w-full object-contain wh-transition"
                        />
                      </div>
                      <div className="mt-2.5 flex w-full items-center justify-between text-xs font-semibold text-[var(--color-navy)]">
                        <span>Page {thumb.pageIndex + 1} ({angle}°)</span>
                        <IconButton
                          aria-label={`Rotate page ${thumb.pageIndex + 1} clockwise`}
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setPageRotations((prev) => ({
                              ...prev,
                              [thumb.pageIndex]: ((prev[thumb.pageIndex] ?? 0) + 90) % 360,
                            }))
                          }
                        >
                          <RotateCw className="h-4 w-4" aria-hidden="true" />
                        </IconButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reorder PDF Controls */}
          {mode === "reorder-pdf" && thumbnails.length > 0 && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {pageOrder.map((origIdx, posIdx) => {
                const thumb = thumbnails[origIdx];
                if (!thumb) return null;
                return (
                  <div
                    key={`${origIdx}-${posIdx}`}
                    className="flex flex-col items-center rounded-[12px] border border-[var(--color-border-soft)] bg-white p-3 wh-shadow"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb.dataUrl}
                      alt={`Original page ${origIdx + 1}, currently position ${posIdx + 1}`}
                      className="h-32 w-auto rounded-[6px] border border-[var(--color-border-soft)] object-contain"
                    />
                    <div className="mt-2 text-xs font-semibold text-[var(--color-navy)]">
                      Pos {posIdx + 1} <span className="text-[var(--color-text-muted)]">(Orig {origIdx + 1})</span>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      <IconButton
                        aria-label={`Move original page ${origIdx + 1} earlier`}
                        size="sm"
                        variant="secondary"
                        disabled={posIdx === 0}
                        onClick={() => {
                          const next = [...pageOrder];
                          [next[posIdx - 1], next[posIdx]] = [next[posIdx], next[posIdx - 1]];
                          setPageOrder(next);
                        }}
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        aria-label={`Move original page ${origIdx + 1} later`}
                        size="sm"
                        variant="secondary"
                        disabled={posIdx === pageOrder.length - 1}
                        onClick={() => {
                          const next = [...pageOrder];
                          [next[posIdx + 1], next[posIdx]] = [next[posIdx], next[posIdx + 1]];
                          setPageOrder(next);
                        }}
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </IconButton>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Delete / Extract / Duplicate Page Selector */}
          {(mode === "delete-pdf-pages" ||
            mode === "extract-pdf-pages" ||
            mode === "duplicate-pdf-pages") &&
            thumbnails.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-end gap-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
                  <div className="w-full sm:w-auto sm:min-w-[200px] sm:flex-1">
                    <label htmlFor="page-range-input" className="block text-sm font-semibold text-[var(--color-navy)]">
                      Type page numbers or click thumbnails below
                    </label>
                    <input
                      id="page-range-input"
                      type="text"
                      value={rangeInput}
                      onChange={(e) => handleRangeInputChange(e.target.value)}
                      placeholder="e.g. 1, 3-5"
                      className="mt-1 min-h-11 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-3 text-sm"
                    />
                  </div>
                  {mode === "extract-pdf-pages" && (
                    <label className="flex min-h-11 items-center gap-2 text-sm font-medium text-[var(--color-navy)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={extractSeparate}
                        onChange={(e) => setExtractSeparate(e.target.checked)}
                        className="h-4 w-4 accent-[var(--color-electric-blue)]"
                      />
                      <span>Export each selected page as a separate PDF (ZIP)</span>
                    </label>
                  )}
                  {mode === "duplicate-pdf-pages" && (
                    <div className="flex flex-wrap items-center gap-3">
                      <div>
                        <label htmlFor="dup-copies" className="block text-xs font-semibold text-[var(--color-navy)]">
                          Extra copies
                        </label>
                        <input
                          id="dup-copies"
                          type="number"
                          min={1}
                          max={20}
                          value={duplicateCopies}
                          onChange={(e) => setDuplicateCopies(Math.max(1, Number(e.target.value) || 1))}
                          className="mt-1 min-h-10 w-24 rounded-[4px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="dup-place" className="block text-xs font-semibold text-[var(--color-navy)]">
                          Placement
                        </label>
                        <select
                          id="dup-place"
                          value={duplicatePlacement}
                          onChange={(e) => setDuplicatePlacement(e.target.value as "inline" | "end")}
                          className="wh-select mt-1 min-h-10 px-2.5 text-sm"
                        >
                          <option value="inline">Immediately after page</option>
                          <option value="end">Append to end</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
                  {thumbnails.map((thumb) => {
                    const active = selectedPages.includes(thumb.pageIndex);
                    return (
                      <button
                        key={thumb.pageIndex}
                        type="button"
                        aria-pressed={active}
                        onClick={() => togglePageSelection(thumb.pageIndex)}
                        className={cn(
                          "relative flex flex-col items-center rounded-[12px] border p-2.5 cursor-pointer wh-transition",
                          active
                            ? mode === "delete-pdf-pages"
                              ? "border-[var(--color-error)] bg-[var(--color-error-bg)]"
                              : "border-[var(--color-electric-blue)] bg-[var(--color-bg-light)]"
                            : "border-[var(--color-border-soft)] bg-white hover:border-[var(--color-electric-blue)]"
                        )}
                      >
                        <span
                          className={cn(
                            "absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full text-white",
                            active
                              ? mode === "delete-pdf-pages"
                                ? "bg-[var(--color-error)]"
                                : "bg-[var(--color-electric-blue)]"
                              : "border border-[var(--color-border-soft)] bg-white"
                          )}
                        >
                          {active &&
                            (mode === "delete-pdf-pages" ? (
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <Check className="h-3 w-3" aria-hidden="true" />
                            ))}
                        </span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumb.dataUrl}
                          alt={`Page ${thumb.pageIndex + 1}`}
                          className="h-28 w-auto rounded-[6px] object-contain"
                        />
                        <span className="mt-1.5 text-xs font-semibold text-[var(--color-navy)]">
                          Page {thumb.pageIndex + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          {/* Crop PDF Controls */}
          {mode === "crop-pdf" && cropPreview && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="flex items-center justify-center rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
                <div className="relative inline-block overflow-hidden rounded-[6px] border border-[var(--color-border-soft)] bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cropPreview.dataUrl}
                    alt="Page 1 crop preview"
                    className="max-h-80 w-auto block wh-transition"
                    style={cropRotateDeg !== 0 ? { transform: `rotate(${cropRotateDeg}deg)` } : undefined}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute border-2 border-[var(--color-electric-blue)] bg-[var(--color-electric-blue)]/10"
                    style={{
                      top: `${cropTop}%`,
                      right: `${cropRight}%`,
                      bottom: `${cropBottom}%`,
                      left: `${cropLeft}%`,
                    }}
                  />
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border-soft)] pb-3">
                  <span className="text-xs font-semibold text-[var(--color-navy)]">Rotate pages:</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setCropRotateDeg((d) => (d + 90) % 360)}
                  >
                    +90°
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setCropRotateDeg((d) => (d + 270) % 360)}
                  >
                    -90°
                  </Button>
                  {cropRotateDeg !== 0 && (
                    <Button variant="ghost" size="sm" onClick={() => setCropRotateDeg(0)}>
                      Reset ({cropRotateDeg}°)
                    </Button>
                  )}
                </div>
                {[
                  { id: "crop-top", label: "Top trim (%)", val: cropTop, set: setCropTop },
                  { id: "crop-right", label: "Right trim (%)", val: cropRight, set: setCropRight },
                  { id: "crop-bottom", label: "Bottom trim (%)", val: cropBottom, set: setCropBottom },
                  { id: "crop-left", label: "Left trim (%)", val: cropLeft, set: setCropLeft },
                ].map((ctrl) => (
                  <div key={ctrl.id}>
                    <div className="flex justify-between text-sm font-semibold text-[var(--color-navy)]">
                      <label htmlFor={ctrl.id}>{ctrl.label}</label>
                      <span>{ctrl.val}%</span>
                    </div>
                    <input
                      id={ctrl.id}
                      type="range"
                      min={0}
                      max={40}
                      value={ctrl.val}
                      onChange={(e) => ctrl.set(Number(e.target.value))}
                      className="mt-1 w-full accent-[var(--color-electric-blue)]"
                    />
                  </div>
                ))}
                <div>
                  <label htmlFor="crop-scope" className="block text-sm font-semibold text-[var(--color-navy)]">
                    Apply crop to
                  </label>
                  <select
                    id="crop-scope"
                    value={cropScope}
                    onChange={(e) => setCropScope(e.target.value as "all" | "first")}
                    className="wh-select mt-1 min-h-11 w-full px-3 text-sm"
                  >
                    <option value="all">All pages ({pageCount || 1})</option>
                    <option value="first">First page only</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Resize PDF Controls */}
          {mode === "resize-pdf" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5">
              <div>
                <label htmlFor="resize-target" className="block text-sm font-semibold text-[var(--color-navy)]">
                  Target page size
                </label>
                <select
                  id="resize-target"
                  value={targetSize}
                  onChange={(e) => setTargetSize(e.target.value as typeof targetSize)}
                  className="wh-select mt-1.5 min-h-11 w-full px-3 text-sm"
                >
                  <option value="A4">A4 (210 × 297 mm)</option>
                  <option value="Letter">US Letter (8.5 × 11 in)</option>
                  <option value="Legal">US Legal (8.5 × 14 in)</option>
                  <option value="A3">A3 (297 × 420 mm)</option>
                  <option value="A5">A5 (148 × 210 mm)</option>
                </select>
              </div>
              <div>
                <label htmlFor="resize-orient" className="block text-sm font-semibold text-[var(--color-navy)]">
                  Orientation
                </label>
                <select
                  id="resize-orient"
                  value={targetOrientation}
                  onChange={(e) => setTargetOrientation(e.target.value as typeof targetOrientation)}
                  className="wh-select mt-1.5 min-h-11 w-full px-3 text-sm"
                >
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </div>
            </div>
          )}

          {/* Add Page Numbers Controls */}
          {mode === "add-page-numbers" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5">
              <div>
                <label htmlFor="num-pos" className="block text-sm font-semibold text-[var(--color-navy)]">
                  Position
                </label>
                <select
                  id="num-pos"
                  value={numPosition}
                  onChange={(e) => setNumPosition(e.target.value as typeof numPosition)}
                  className="wh-select mt-1.5 min-h-11 w-full px-3 text-sm"
                >
                  <option value="bottom-center">Bottom Center</option>
                  <option value="bottom-right">Bottom Right</option>
                  <option value="bottom-left">Bottom Left</option>
                  <option value="top-center">Top Center</option>
                  <option value="top-right">Top Right</option>
                </select>
              </div>
              <div>
                <label htmlFor="num-fmt" className="block text-sm font-semibold text-[var(--color-navy)]">
                  Format
                </label>
                <select
                  id="num-fmt"
                  value={numFormat}
                  onChange={(e) => setNumFormat(e.target.value as typeof numFormat)}
                  className="wh-select mt-1.5 min-h-11 w-full px-3 text-sm"
                >
                  <option value="page-n-of-total">Page 1 of N</option>
                  <option value="page-n">Page 1</option>
                  <option value="number">1, 2, 3...</option>
                </select>
              </div>
              <div>
                <label htmlFor="num-start-page" className="block text-sm font-semibold text-[var(--color-navy)]">
                  Start applying on page
                </label>
                <input
                  id="num-start-page"
                  type="number"
                  min={1}
                  value={numStartFromPage}
                  onChange={(e) => setNumStartFromPage(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1.5 min-h-11 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="num-start-val" className="block text-sm font-semibold text-[var(--color-navy)]">
                  First label number
                </label>
                <input
                  id="num-start-val"
                  type="number"
                  min={1}
                  value={numStartNumber}
                  onChange={(e) => setNumStartNumber(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1.5 min-h-11 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="num-size" className="block text-sm font-semibold text-[var(--color-navy)]">
                  Font size (pt)
                </label>
                <input
                  id="num-size"
                  type="number"
                  min={8}
                  max={28}
                  value={numFontSize}
                  onChange={(e) => setNumFontSize(Math.max(8, Number(e.target.value) || 11))}
                  className="mt-1.5 min-h-11 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-3 text-sm"
                />
              </div>
            </div>
          )}

          {/* Add Watermark Controls */}
          {mode === "add-watermark" && (
            <div className="space-y-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5">
              <Tabs
                ariaLabel="Watermark type"
                activeId={wmType}
                onChange={setWmType}
                tabs={[
                  { id: "text", label: "Text Watermark" },
                  { id: "image", label: "Image / Logo Watermark" },
                ]}
              />
              {wmType === "text" ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="wm-text" className="block text-sm font-semibold text-[var(--color-navy)]">
                      Watermark text
                    </label>
                    <input
                      id="wm-text"
                      type="text"
                      value={wmText}
                      onChange={(e) => setWmText(e.target.value)}
                      className="mt-1.5 min-h-11 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="wm-size" className="block text-sm font-semibold text-[var(--color-navy)]">
                      Font size ({wmFontSize} pt)
                    </label>
                    <input
                      id="wm-size"
                      type="range"
                      min={16}
                      max={84}
                      value={wmFontSize}
                      onChange={(e) => setWmFontSize(Number(e.target.value))}
                      className="mt-3 w-full accent-[var(--color-electric-blue)]"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label htmlFor="wm-img" className="block text-sm font-semibold text-[var(--color-navy)]">
                    Select PNG or JPG logo image
                  </label>
                  <input
                    id="wm-img"
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={(e) => setWmImageFile(e.target.files?.[0] ?? null)}
                    className="mt-1.5 block text-sm"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="wm-opacity" className="block text-sm font-semibold text-[var(--color-navy)]">
                    Opacity ({Math.round(wmOpacity * 100)}%)
                  </label>
                  <input
                    id="wm-opacity"
                    type="range"
                    min={0.08}
                    max={0.9}
                    step={0.04}
                    value={wmOpacity}
                    onChange={(e) => setWmOpacity(Number(e.target.value))}
                    className="mt-2 w-full accent-[var(--color-electric-blue)]"
                  />
                </div>
                <div>
                  <label htmlFor="wm-angle" className="block text-sm font-semibold text-[var(--color-navy)]">
                    Rotation ({wmAngle}°)
                  </label>
                  <input
                    id="wm-angle"
                    type="range"
                    min={-90}
                    max={90}
                    step={5}
                    value={wmAngle}
                    onChange={(e) => setWmAngle(Number(e.target.value))}
                    className="mt-2 w-full accent-[var(--color-electric-blue)]"
                  />
                </div>
              </div>

              {wmType === "text" && (
                <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-navy)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wmTiled}
                    onChange={(e) => setWmTiled(e.target.checked)}
                    className="h-4 w-4 accent-[var(--color-electric-blue)]"
                  />
                  <span>Tile watermark across the entire page</span>
                </label>
              )}
            </div>
          )}

          {/* Flatten PDF Controls */}
          {mode === "flatten-pdf" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                {
                  id: "forms",
                  title: "Lock Form Fields",
                  desc: "Locks fillable form fields so they can't be edited while keeping text sharp.",
                },
                {
                  id: "raster",
                  title: "Full Page Lock (Flat Image)",
                  desc: "Turns all pages, signatures, and notes into non-editable page images.",
                },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-[12px] border p-4",
                    flattenMode === opt.id
                      ? "border-[var(--color-electric-blue)] bg-[var(--color-bg-light)]"
                      : "border-[var(--color-border-soft)] bg-white"
                  )}
                >
                  <input
                    type="radio"
                    name="flatten-mode"
                    checked={flattenMode === opt.id}
                    onChange={() => setFlattenMode(opt.id as "forms" | "raster")}
                    className="mt-1 accent-[var(--color-electric-blue)]"
                  />
                  <div>
                    <div className="text-sm font-semibold text-[var(--color-navy)]">{opt.title}</div>
                    <div className="text-xs text-[var(--color-text-muted)]">{opt.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          )}

          {busy && <ProgressBar value={progress} label={`Processing ${tool.name}...`} />}
          {error && <ErrorState message={error} onRetry={() => setError(null)} retryLabel="Dismiss" />}

          <div className="flex flex-wrap items-center gap-3">
            {mode === "delete-pdf-pages" ? (
              <Button
                variant="destructive"
                size="lg"
                disabled={selectedPages.length === 0 || busy || loadingPreview}
                isLoading={busy}
                onClick={() => setConfirmDeleteOpen(true)}
                className="w-full sm:w-auto"
              >
                Delete {selectedPages.length} Selected Page(s)
              </Button>
            ) : (
              <Button
                variant="primary"
                size="lg"
                isLoading={busy}
                loadingLabel="Processing..."
                disabled={
                  busy ||
                  loadingPreview ||
                  (mode === "merge-pdf" && files.length < 2) ||
                  ((mode === "extract-pdf-pages" || mode === "duplicate-pdf-pages") &&
                    selectedPages.length === 0)
                }
                onClick={() => void runAction()}
                className="w-full sm:w-auto"
              >
                <span className="inline-flex items-center gap-2">
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{tool.name}</span>
                </span>
              </Button>
            )}
          </div>

          <ConfirmDialog
            open={confirmDeleteOpen}
            title="Confirm page deletion"
            description={`Remove ${selectedPages.length} selected page(s) and generate a new PDF with ${Math.max(
              0,
              pageCount - selectedPages.length
            )} remaining page(s)?`}
            confirmLabel="Delete pages"
            cancelLabel="Keep all pages"
            destructive={true}
            onCancel={() => setConfirmDeleteOpen(false)}
            onConfirm={() => {
              setConfirmDeleteOpen(false);
              void runAction();
            }}
          />
        </div>
      )}
    </div>
  );
}
