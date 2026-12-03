"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { ToolDefinition } from "@/lib/tool-types";
import { getOptimalConcurrency, mapWithConcurrency } from "@/lib/processors/concurrency";
import {
  mergePhotoAndSignature,
  mmToPixels,
  normalizeImageFileForPdf,
  reduceImageToTargetKb,
  renderImageTransformed,
} from "@/lib/processors/image-core";
import { combineMixedCertificatesToPdf } from "@/lib/processors/pdf-core";
import {
  extractPdfTextPages,
  reducePdfToTargetKb,
  renderPdfPagesForOcr,
} from "@/lib/processors/pdf-render";
import {
  runOcrBatchOnImages,
  runOcrOnImageSource,
  type OcrLanguage,
} from "@/lib/processors/ocr-core";
import { createZipBlob } from "@/lib/processors/zip-core";
import { stripExtension } from "@/lib/utils";
import { UploadDropzone } from "@/components/tools/UploadDropzone";
import { FileList, type ManagedFileItem } from "@/components/tools/FileList";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ErrorState } from "@/components/ui/ErrorState";
import { useToast } from "@/components/ui/Toast";
import { trackToolEvent } from "@/lib/analytics";
import { SharedResultBar, type ProcessedOutput } from "./SharedResultBar";

interface PhotoPreset {
  id: string;
  label: string;
  unit: "mm" | "px";
  width: number;
  height: number;
  dpi: number;
  maxKb: number;
}

const PHOTO_PRESETS: PhotoPreset[] = [
  { id: "passport", label: "Indian Passport (35×45 mm)", unit: "mm", width: 35, height: 45, dpi: 300, maxKb: 50 },
  { id: "pan", label: "PAN Card (25×35 mm)", unit: "mm", width: 25, height: 35, dpi: 200, maxKb: 40 },
  { id: "visa", label: "US / Standard Visa (51×51 mm / 2×2 in)", unit: "mm", width: 51, height: 51, dpi: 300, maxKb: 200 },
  { id: "exam", label: "Exam Portal Standard (200×230 px)", unit: "px", width: 200, height: 230, dpi: 200, maxKb: 50 },
];

export function IndianDocsWorkspace({ tool }: { tool: ToolDefinition }) {
  const { pushToast } = useToast();
  const mode = tool.interactionMode;

  const [files, setFiles] = useState<ManagedFileItem[]>([]);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [sigFile, setSigFile] = useState<File | null>(null);

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const [statusNote, setStatusNote] = useState<string>("Processing...");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedOutput | null>(null);

  // Passport Photo Resizer state
  const [presetId, setPresetId] = useState("passport");
  const [unit, setUnit] = useState<"mm" | "px">("mm");
  const [photoW, setPhotoW] = useState(35);
  const [photoH, setPhotoH] = useState(45);
  const [photoDpi, setPhotoDpi] = useState(300);
  const [photoMaxKb, setPhotoMaxKb] = useState(50);
  const [enforceKb, setEnforceKb] = useState(true);

  // Signature Resizer state
  const [sigW, setSigW] = useState(140);
  const [sigH, setSigH] = useState(60);
  const [sigMaxKb, setSigMaxKb] = useState(20);
  const [cleanPaper, setCleanPaper] = useState(true);

  // Target KB state
  const [targetKb, setTargetKb] = useState(mode === "reduce-pdf-kb" ? 200 : 50);

  // Photo + Signature Merger state
  const [mergeLayout, setMergeLayout] = useState<"vertical" | "horizontal">("vertical");
  const [mergeOutFmt, setMergeOutFmt] = useState<"image/jpeg" | "application/pdf">("image/jpeg");
  const [mergeMaxKb, setMergeMaxKb] = useState(100);

  // Certificates / Exam Maker state
  const [normalizeA4, setNormalizeA4] = useState(true);
  const [certTargetKb, setCertTargetKb] = useState<number>(1000);
  const [useCertKbCap, setUseCertKbCap] = useState(false);

  // OCR state
  const [ocrLang, setOcrLang] = useState<OcrLanguage>("hin+eng");
  const [forcePdfOcr, setForcePdfOcr] = useState(false);
  const [ocrText, setOcrText] = useState<string | null>(null);
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const primaryFile = files[0]?.file ?? null;

  const resetAll = () => {
    setFiles([]);
    setPhotoFile(null);
    setSigFile(null);
    setResult(null);
    setOcrText(null);
    setOcrConfidence(null);
    setError(null);
    setProgress(undefined);
  };

  const selectPhotoPreset = (p: PhotoPreset) => {
    setPresetId(p.id);
    setUnit(p.unit);
    setPhotoW(p.width);
    setPhotoH(p.height);
    setPhotoDpi(p.dpi);
    setPhotoMaxKb(p.maxKb);
  };

  const handleFilesAccepted = (accepted: File[]) => {
    setError(null);
    setResult(null);
    setOcrText(null);

    if (tool.multipleFiles) {
      setFiles((prev) => [
        ...prev,
        ...accepted.map((file, idx) => ({ id: `${Date.now()}-${idx}-${file.name}`, file })),
      ]);
      return;
    }

    setFiles([{ id: `${Date.now()}-${accepted[0].name}`, file: accepted[0] }]);
  };

  const runAction = async () => {
    setBusy(true);
    setError(null);
    setProgress(10);
    setStatusNote(`Running ${tool.name}...`);
    const startedAt = performance.now();

    try {
      const elapsed = () => performance.now() - startedAt;
      if (mode === "passport-photo-resizer" && primaryFile) {
        const pxW = unit === "mm" ? mmToPixels(photoW, photoDpi) : Math.max(20, Math.round(photoW));
        const pxH = unit === "mm" ? mmToPixels(photoH, photoDpi) : Math.max(20, Math.round(photoH));

        if (enforceKb) {
          const out = await reduceImageToTargetKb(primaryFile, photoMaxKb, {
            targetWidth: pxW,
            targetHeight: pxH,
            coverFit: true,
          });
          setResult({
            blob: out.blob,
            filename: `${stripExtension(primaryFile.name)}-${pxW}x${pxH}.jpg`,
            beforeBytes: primaryFile.size,
            note: `Formatted to ${out.width}×${out.height} px (${
              out.reachedTarget ? `within ${photoMaxKb} KB target` : "minimum achievable size at exact pixels"
            }).`,
            durationMs: elapsed(),
          });
        } else {
          const out = await renderImageTransformed(primaryFile, {
            width: pxW,
            height: pxH,
            format: "image/jpeg",
            quality: 0.92,
            coverFit: true,
          });
          setResult({
            blob: out.blob,
            filename: `${stripExtension(primaryFile.name)}-${pxW}x${pxH}.jpg`,
            beforeBytes: primaryFile.size,
            note: `Formatted to ${out.width}×${out.height} px.`,
            durationMs: elapsed(),
          });
        }
      } else if (mode === "signature-resizer" && primaryFile) {
        const out = await reduceImageToTargetKb(primaryFile, sigMaxKb, {
          targetWidth: sigW,
          targetHeight: sigH,
          cleanSignaturePaper: cleanPaper,
          coverFit: false,
        });
        setResult({
          blob: out.blob,
          filename: `${stripExtension(primaryFile.name)}-signature-${sigW}x${sigH}.jpg`,
          beforeBytes: primaryFile.size,
          note: `Resized to ${out.width}×${out.height} px${cleanPaper ? " with paper background cleanup" : ""}.`,
          durationMs: elapsed(),
        });
      } else if (mode === "reduce-image-kb" && primaryFile) {
        const out = await reduceImageToTargetKb(primaryFile, targetKb);
        setResult({
          blob: out.blob,
          filename: `${stripExtension(primaryFile.name)}-${targetKb}kb.jpg`,
          beforeBytes: primaryFile.size,
          note: out.reachedTarget
            ? `Compressed within your ${targetKb} KB target (${out.width}×${out.height} px).`
            : `Reached smallest practical size (${out.width}×${out.height} px).`,
          durationMs: elapsed(),
        });
      } else if (mode === "reduce-pdf-kb" && primaryFile) {
        const bytes = new Uint8Array(await primaryFile.arrayBuffer());
        const out = await reducePdfToTargetKb(bytes, targetKb, setProgress);
        setResult({
          blob: new Blob([new Uint8Array(out.bytes)], { type: "application/pdf" }),
          filename: `${stripExtension(primaryFile.name)}-${targetKb}kb.pdf`,
          beforeBytes: primaryFile.size,
          note: out.reachedTarget
            ? `Reduced under your ${targetKb} KB target.`
            : "Reached minimum readable size across multi-pass compression.",
          durationMs: elapsed(),
        });
      } else if (mode === "photo-signature-merger") {
        if (!photoFile || !sigFile) {
          throw new Error("Please select both a passport photo and a signature image.");
        }
        const out = await mergePhotoAndSignature(photoFile, sigFile, {
          layout: mergeLayout,
          outputFormat: mergeOutFmt,
          maxKb: mergeMaxKb,
        });
        setResult({
          blob: out.blob,
          filename: mergeOutFmt === "application/pdf" ? "photo-signature-sheet.pdf" : "photo-signature-merged.jpg",
          beforeBytes: photoFile.size + sigFile.size,
          note: `Combined photo and signature (${out.width}×${out.height} px).`,
          durationMs: elapsed(),
        });
      } else if (mode === "certificates-to-pdf") {
        if (files.length === 0) throw new Error("Add at least one certificate image or PDF.");
        const beforeBytes = files.reduce((s, f) => s + f.file.size, 0);
        const mixed = await mapWithConcurrency(
          files,
          getOptimalConcurrency(4),
          async (item) => {
            const f = item.file;
            if (f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")) {
              return { kind: "pdf" as const, bytes: new Uint8Array(await f.arrayBuffer()) };
            }
            const img = await normalizeImageFileForPdf(f);
            return { kind: "image" as const, bytes: img.bytes, mime: img.mime };
          },
          (done, total) => setProgress(Math.round((done / total) * 65))
        );
        let pdfBytes = await combineMixedCertificatesToPdf(mixed, normalizeA4);
        if (useCertKbCap && pdfBytes.length > certTargetKb * 1024) {
          const reduced = await reducePdfToTargetKb(pdfBytes, certTargetKb, setProgress);
          pdfBytes = reduced.bytes;
        }
        setResult({
          blob: new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }),
          filename: "certificates-combined.pdf",
          beforeBytes,
          durationMs: elapsed(),
        });
      } else if (mode === "exam-form-pdf-maker") {
        if (!photoFile && !sigFile && files.length === 0) {
          throw new Error("Add at least a photo, signature, or certificate file to build your exam pack.");
        }
        const zipEntries: Array<{ filename: string; data: Blob | Uint8Array }> = [];
        let beforeBytes = 0;

        const tasks: Array<Promise<void>> = [];

        if (photoFile) {
          beforeBytes += photoFile.size;
          const pxW = unit === "mm" ? mmToPixels(photoW, photoDpi) : photoW;
          const pxH = unit === "mm" ? mmToPixels(photoH, photoDpi) : photoH;
          tasks.push(
            reduceImageToTargetKb(photoFile, photoMaxKb, {
              targetWidth: pxW,
              targetHeight: pxH,
              coverFit: true,
            }).then((res) => {
              zipEntries.push({ filename: "01-exam-photo.jpg", data: res.blob });
            })
          );
        }

        if (sigFile) {
          beforeBytes += sigFile.size;
          tasks.push(
            reduceImageToTargetKb(sigFile, sigMaxKb, {
              targetWidth: sigW,
              targetHeight: sigH,
              cleanSignaturePaper: cleanPaper,
            }).then((res) => {
              zipEntries.push({ filename: "02-exam-signature.jpg", data: res.blob });
            })
          );
        }

        if (files.length > 0) {
          beforeBytes += files.reduce((s, f) => s + f.file.size, 0);
          tasks.push(
            (async () => {
              const mixed = await mapWithConcurrency(
                files,
                getOptimalConcurrency(4),
                async (item) => {
                  const f = item.file;
                  if (f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")) {
                    return { kind: "pdf" as const, bytes: new Uint8Array(await f.arrayBuffer()) };
                  }
                  const img = await normalizeImageFileForPdf(f);
                  return { kind: "image" as const, bytes: img.bytes, mime: img.mime };
                }
              );
              let pdfBytes = await combineMixedCertificatesToPdf(mixed, true);
              if (useCertKbCap && pdfBytes.length > certTargetKb * 1024) {
                const reduced = await reducePdfToTargetKb(pdfBytes, certTargetKb);
                pdfBytes = reduced.bytes;
              }
              zipEntries.push({ filename: "03-certificates-combined.pdf", data: pdfBytes });
            })()
          );
        }

        await Promise.all(tasks);
        const zip = await createZipBlob(zipEntries);
        setResult({
          blob: zip,
          filename: "webhurry-exam-application-pack.zip",
          beforeBytes,
          note: `Packaged ${zipEntries.length} portal-ready file(s) in parallel inside one ZIP.`,
          durationMs: elapsed(),
        });
      } else if (mode === "hindi-ocr" && primaryFile) {
        setStatusNote("Loading OCR engine & language pack...");
        const ocr = await runOcrOnImageSource(primaryFile, ocrLang, (status, pct) => {
          setStatusNote(status);
          setProgress(pct);
        });
        setOcrText(ocr.text || "(No text recognized in image)");
        setOcrConfidence(ocr.confidence);
      } else if (mode === "hindi-pdf-text" && primaryFile) {
        const bytes = new Uint8Array(await primaryFile.arrayBuffer());
        if (!forcePdfOcr) {
          setStatusNote("Reading embedded PDF text layer...");
          const direct = await extractPdfTextPages(bytes, setProgress);
          if (direct.totalCharacters >= 25) {
            setOcrText(
              direct.pages.map((p, idx) => `--- Page ${idx + 1} ---\n${p}`).join("\n\n")
            );
            setOcrConfidence(null);
            setProgress(100);
            trackToolEvent("tool_completed", { tool_slug: tool.slug, category: tool.category });
            setBusy(false);
            return;
          }
        }

        setStatusNote("Rendering pages in parallel for browser OCR...");
        const pageImages = await renderPdfPagesForOcr(bytes, 12);
        const batchRes = await runOcrBatchOnImages(pageImages, ocrLang, (status, pct) => {
          setStatusNote(status);
          setProgress(pct);
        });

        setOcrText(
          batchRes.pages.map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`).join("\n\n")
        );
        setOcrConfidence(batchRes.avgConfidence);
      }

      setProgress(100);
      trackToolEvent("tool_completed", { tool_slug: tool.slug, category: tool.category });
      pushToast({
        tone: "success",
        title: `${tool.name} complete`,
        description: "Processed privately in your browser.",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Processing failed.");
      trackToolEvent("tool_failed", { tool_slug: tool.slug, category: tool.category });
    } finally {
      setBusy(false);
    }
  };

  // Render OCR Text Output Panel
  if (ocrText !== null && primaryFile) {
    return (
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-[12px] border border-[#BBF7D0] bg-[var(--color-success-bg)] p-4">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-sm font-bold text-[var(--color-navy)] [overflow-wrap:anywhere]">
              Text extracted from {primaryFile.name}
            </span>
            {ocrConfidence !== null && <Badge tone="client">OCR Confidence: {ocrConfidence}%</Badge>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                await navigator.clipboard.writeText(ocrText);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              <span className="inline-flex items-center gap-1.5">
                {copied ? <Check className="h-4 w-4 text-[var(--color-success)]" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? "Copied" : "Copy text"}</span>
              </span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const blob = new Blob([ocrText], { type: "text/plain;charset=utf-8" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `${stripExtension(primaryFile.name)}-extracted.txt`;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
              }}
            >
              Download .txt
            </Button>
            <Button variant="ghost" size="sm" onClick={resetAll}>
              Scan another
            </Button>
          </div>
        </div>

        <textarea
          readOnly
          rows={12}
          aria-label="Extracted Hindi and English text"
          value={ocrText}
          className="w-full rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4 text-sm leading-relaxed text-[var(--color-navy)]"
        />
      </div>
    );
  }

  if (result) {
    return <SharedResultBar result={result} onReset={resetAll} />;
  }

  // Dedicated dual-input UI for Photo+Signature Merger & Exam Form Bundle Maker
  if (mode === "photo-signature-merger" || mode === "exam-form-pdf-maker") {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
            <label htmlFor="indian-photo-input" className="block text-sm font-bold text-[var(--color-navy)]">
              1. Passport / Profile Photo
            </label>
            <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">JPG, PNG, or WebP</p>
            <input
              id="indian-photo-input"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              className="mt-3 block w-full text-sm"
            />
            {photoFile && (
              <p className="mt-2 text-xs font-semibold text-[var(--color-royal-blue)]">
                Selected: {photoFile.name}
              </p>
            )}
          </div>

          <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
            <label htmlFor="indian-sig-input" className="block text-sm font-bold text-[var(--color-navy)]">
              2. Scanned Signature
            </label>
            <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">Plain paper ink scan (JPG, PNG, WebP)</p>
            <input
              id="indian-sig-input"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => setSigFile(e.target.files?.[0] ?? null)}
              className="mt-3 block w-full text-sm"
            />
            {sigFile && (
              <p className="mt-2 text-xs font-semibold text-[var(--color-royal-blue)]">
                Selected: {sigFile.name}
              </p>
            )}
          </div>
        </div>

        {mode === "photo-signature-merger" ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4">
            <div>
              <label htmlFor="psm-layout" className="block text-xs font-semibold text-[var(--color-navy)]">
                Arrangement
              </label>
              <select
                id="psm-layout"
                value={mergeLayout}
                onChange={(e) => setMergeLayout(e.target.value as "vertical" | "horizontal")}
                className="wh-select mt-1 min-h-10 w-full px-2.5 text-sm"
              >
                <option value="vertical">Photo on top, Signature below</option>
                <option value="horizontal">Side-by-side</option>
              </select>
            </div>
            <div>
              <label htmlFor="psm-fmt" className="block text-xs font-semibold text-[var(--color-navy)]">
                Output format
              </label>
              <select
                id="psm-fmt"
                value={mergeOutFmt}
                onChange={(e) => setMergeOutFmt(e.target.value as typeof mergeOutFmt)}
                className="wh-select mt-1 min-h-10 w-full px-2.5 text-sm"
              >
                <option value="image/jpeg">Combined JPG Image</option>
                <option value="application/pdf">Printable A4 PDF</option>
              </select>
            </div>
            <div>
              <label htmlFor="psm-kb" className="block text-xs font-semibold text-[var(--color-navy)]">
                Max size (KB)
              </label>
              <input
                id="psm-kb"
                type="number"
                min={15}
                max={2000}
                value={mergeMaxKb}
                onChange={(e) => setMergeMaxKb(Math.max(15, Number(e.target.value) || 100))}
                className="mt-1 min-h-10 w-full rounded-[4px] border border-[var(--color-border-soft)] px-2.5 text-sm"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4 space-y-3">
              <div className="text-sm font-bold text-[var(--color-navy)]">
                3. Supporting Certificates &amp; Marksheets (optional, images or PDFs)
              </div>
              <UploadDropzone
                acceptedExtensions={[".jpg", ".jpeg", ".png", ".webp", ".pdf"]}
                acceptedMimeTypes={["image/jpeg", "image/png", "image/webp", "application/pdf"]}
                maxRecommendedMb={100}
                multiple={true}
                label="Add marksheets, caste/income certificate, or ID scans"
                onFilesAccepted={handleFilesAccepted}
              />
              {files.length > 0 && (
                <FileList
                  items={files}
                  reorderable={true}
                  onReorder={setFiles}
                  onRemove={(id) => setFiles((prev) => prev.filter((item) => item.id !== id))}
                />
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
              <div>
                <label htmlFor="exam-pw" className="block text-xs font-semibold text-[var(--color-navy)]">
                  Photo width ({unit})
                </label>
                <input
                  id="exam-pw"
                  type="number"
                  value={photoW}
                  onChange={(e) => setPhotoW(Math.max(10, Number(e.target.value) || 35))}
                  className="mt-1 min-h-10 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="exam-ph" className="block text-xs font-semibold text-[var(--color-navy)]">
                  Photo height ({unit})
                </label>
                <input
                  id="exam-ph"
                  type="number"
                  value={photoH}
                  onChange={(e) => setPhotoH(Math.max(10, Number(e.target.value) || 45))}
                  className="mt-1 min-h-10 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="exam-pkb" className="block text-xs font-semibold text-[var(--color-navy)]">
                  Photo max KB
                </label>
                <input
                  id="exam-pkb"
                  type="number"
                  value={photoMaxKb}
                  onChange={(e) => setPhotoMaxKb(Math.max(10, Number(e.target.value) || 50))}
                  className="mt-1 min-h-10 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="exam-skb" className="block text-xs font-semibold text-[var(--color-navy)]">
                  Signature max KB
                </label>
                <input
                  id="exam-skb"
                  type="number"
                  value={sigMaxKb}
                  onChange={(e) => setSigMaxKb(Math.max(5, Number(e.target.value) || 20))}
                  className="mt-1 min-h-10 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {busy && <ProgressBar value={progress} label={statusNote} />}
        {error && <ErrorState message={error} onRetry={() => setError(null)} retryLabel="Dismiss" />}

        <Button
          variant="primary"
          size="lg"
          isLoading={busy}
          disabled={busy}
          onClick={() => void runAction()}
          className="w-full sm:w-auto"
        >
          {mode === "exam-form-pdf-maker" ? "Build Exam Application ZIP" : "Merge Photo & Signature"}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {files.length === 0 ? (
        <UploadDropzone
          acceptedExtensions={tool.acceptedExtensions}
          acceptedMimeTypes={tool.acceptedMimeTypes}
          maxRecommendedMb={tool.maxRecommendedMb}
          multiple={tool.multipleFiles}
          onFilesAccepted={handleFilesAccepted}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[var(--color-navy)]">
              {tool.multipleFiles ? `${files.length} file(s) in order` : primaryFile?.name}
            </h2>
            <Button variant="ghost" size="sm" onClick={resetAll}>
              Change file
            </Button>
          </div>

          {tool.multipleFiles && (
            <FileList
              items={files}
              reorderable={true}
              onReorder={setFiles}
              onRemove={(id) => setFiles((prev) => prev.filter((item) => item.id !== id))}
            />
          )}

          {/* Passport Photo Resizer Controls */}
          {mode === "passport-photo-resizer" && (
            <div className="space-y-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5">
              <div className="flex flex-wrap gap-2">
                {PHOTO_PRESETS.map((p) => (
                  <Button
                    key={p.id}
                    variant={presetId === p.id ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => selectPhotoPreset(p)}
                  >
                    {p.label}
                  </Button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                <div>
                  <label htmlFor="pp-unit" className="block text-xs font-semibold text-[var(--color-navy)]">
                    Unit
                  </label>
                  <select
                    id="pp-unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as "mm" | "px")}
                    className="wh-select mt-1 min-h-10 w-full px-2.5 text-sm"
                  >
                    <option value="mm">Millimeters (mm)</option>
                    <option value="px">Pixels (px)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pp-w" className="block text-xs font-semibold text-[var(--color-navy)]">
                    Width ({unit})
                  </label>
                  <input
                    id="pp-w"
                    type="number"
                    min={10}
                    value={photoW}
                    onChange={(e) => setPhotoW(Math.max(10, Number(e.target.value) || 35))}
                    className="mt-1 min-h-10 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="pp-h" className="block text-xs font-semibold text-[var(--color-navy)]">
                    Height ({unit})
                  </label>
                  <input
                    id="pp-h"
                    type="number"
                    min={10}
                    value={photoH}
                    onChange={(e) => setPhotoH(Math.max(10, Number(e.target.value) || 45))}
                    className="mt-1 min-h-10 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="pp-dpi" className="block text-xs font-semibold text-[var(--color-navy)]">
                    DPI
                  </label>
                  <input
                    id="pp-dpi"
                    type="number"
                    min={72}
                    max={600}
                    value={photoDpi}
                    onChange={(e) => setPhotoDpi(Math.max(72, Number(e.target.value) || 300))}
                    className="mt-1 min-h-10 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="pp-kb" className="block text-xs font-semibold text-[var(--color-navy)]">
                    Max KB
                  </label>
                  <input
                    id="pp-kb"
                    type="number"
                    min={10}
                    max={2000}
                    value={photoMaxKb}
                    onChange={(e) => setPhotoMaxKb(Math.max(10, Number(e.target.value) || 50))}
                    className="mt-1 min-h-10 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-navy)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={enforceKb}
                  onChange={(e) => setEnforceKb(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-electric-blue)]"
                />
                <span>Keep file size under {photoMaxKb} KB</span>
              </label>
            </div>
          )}

          {/* Signature Resizer Controls */}
          {mode === "signature-resizer" && (
            <div className="space-y-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="sig-w" className="block text-xs font-semibold text-[var(--color-navy)]">
                    Width (px)
                  </label>
                  <input
                    id="sig-w"
                    type="number"
                    min={40}
                    value={sigW}
                    onChange={(e) => setSigW(Math.max(40, Number(e.target.value) || 140))}
                    className="mt-1 min-h-10 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="sig-h" className="block text-xs font-semibold text-[var(--color-navy)]">
                    Height (px)
                  </label>
                  <input
                    id="sig-h"
                    type="number"
                    min={20}
                    value={sigH}
                    onChange={(e) => setSigH(Math.max(20, Number(e.target.value) || 60))}
                    className="mt-1 min-h-10 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="sig-kb" className="block text-xs font-semibold text-[var(--color-navy)]">
                    Target max KB
                  </label>
                  <input
                    id="sig-kb"
                    type="number"
                    min={5}
                    max={500}
                    value={sigMaxKb}
                    onChange={(e) => setSigMaxKb(Math.max(5, Number(e.target.value) || 20))}
                    className="mt-1 min-h-10 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-navy)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cleanPaper}
                  onChange={(e) => setCleanPaper(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-electric-blue)]"
                />
                <span>Paper Clean mode (brighten gray camera background to crisp white)</span>
              </label>
            </div>
          )}

          {/* Target KB Reducer Controls */}
          {(mode === "reduce-image-kb" || mode === "reduce-pdf-kb") && (
            <div className="space-y-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5">
              <div className="flex flex-wrap gap-2">
                {(mode === "reduce-image-kb"
                  ? [20, 50, 100, 200, 300]
                  : [100, 200, 500, 1000, 2000]
                ).map((kb) => (
                  <Button
                    key={kb}
                    variant={targetKb === kb ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => setTargetKb(kb)}
                  >
                    {kb >= 1000 ? `${kb / 1000} MB` : `${kb} KB`}
                  </Button>
                ))}
              </div>
              <div>
                <label htmlFor="target-kb-input" className="block text-sm font-semibold text-[var(--color-navy)]">
                  Exact target size (KB)
                </label>
                <input
                  id="target-kb-input"
                  type="number"
                  min={5}
                  max={25000}
                  value={targetKb}
                  onChange={(e) => setTargetKb(Math.max(5, Number(e.target.value) || 50))}
                  className="mt-1.5 min-h-11 w-48 rounded-[4px] border border-[var(--color-border-soft)] bg-white px-3 text-sm"
                />
              </div>
            </div>
          )}

          {/* Certificates to PDF Options */}
          {mode === "certificates-to-pdf" && (
            <div className="space-y-3 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
              <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-navy)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={normalizeA4}
                  onChange={(e) => setNormalizeA4(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-electric-blue)]"
                />
                <span>Normalize all certificates onto uniform A4 pages</span>
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-navy)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useCertKbCap}
                    onChange={(e) => setUseCertKbCap(e.target.checked)}
                    className="h-4 w-4 accent-[var(--color-electric-blue)]"
                  />
                  <span>Keep final PDF under</span>
                </label>
                <input
                  type="number"
                  aria-label="Certificate PDF maximum KB"
                  min={100}
                  max={20000}
                  value={certTargetKb}
                  disabled={!useCertKbCap}
                  onChange={(e) => setCertTargetKb(Math.max(100, Number(e.target.value) || 1000))}
                  className="min-h-9 w-28 rounded-[4px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm disabled:opacity-50"
                />
                <span className="text-xs text-[var(--color-text-muted)]">KB</span>
              </div>
            </div>
          )}

          {/* Hindi OCR & PDF Extractor Controls */}
          {(mode === "hindi-ocr" || mode === "hindi-pdf-text") && (
            <div className="space-y-3 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5">
              <div>
                <label htmlFor="ocr-lang" className="block text-sm font-semibold text-[var(--color-navy)]">
                  Recognition language
                </label>
                <select
                  id="ocr-lang"
                  value={ocrLang}
                  onChange={(e) => setOcrLang(e.target.value as OcrLanguage)}
                  className="wh-select mt-1.5 min-h-11 w-full max-w-sm px-3 text-sm"
                >
                  <option value="hin+eng">Hindi (Devanagari) + English</option>
                  <option value="hin">Hindi (Devanagari only)</option>
                  <option value="eng">English only</option>
                </select>
              </div>
              {mode === "hindi-pdf-text" && (
                <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-navy)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={forcePdfOcr}
                    onChange={(e) => setForcePdfOcr(e.target.checked)}
                    className="h-4 w-4 accent-[var(--color-electric-blue)]"
                  />
                  <span>Force OCR mode (use for scanned PDFs or legacy Kruti Dev fonts)</span>
                </label>
              )}
            </div>
          )}

          {busy && <ProgressBar value={progress} label={statusNote} />}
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
