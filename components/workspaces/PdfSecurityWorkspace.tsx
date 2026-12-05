"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import type { ToolDefinition } from "@/lib/tool-types";
import {
  placeVisualSignatureOnPdf,
  readPdfMetadata,
  updatePdfMetadata,
  type PdfMetadataFields,
} from "@/lib/processors/pdf-core";
import {
  analyzePdfHealth,
  getPdfInfoAndThumbnails,
  prewarmPdfJsWorker,
  redactPdfPermanently,
  renderPdfPageToDataUrl,
  type PdfHealthReport,
  type RedactionBoxRatio,
} from "@/lib/processors/pdf-render";
import { runPdfWorkerJob } from "@/lib/workers/run-pdf-worker";
import { stripExtension } from "@/lib/utils";
import { UploadDropzone } from "@/components/tools/UploadDropzone";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ErrorState } from "@/components/ui/ErrorState";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/Tabs";
import { useToast } from "@/components/ui/Toast";
import { trackToolEvent } from "@/lib/analytics";
import { SharedResultBar, type ProcessedOutput } from "./SharedResultBar";

export function PdfSecurityWorkspace({ tool }: { tool: ToolDefinition }) {
  const { pushToast } = useToast();
  const mode = tool.interactionMode;

  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedOutput | null>(null);

  // Protect / Unlock state
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [allowPrinting, setAllowPrinting] = useState(true);
  const [allowCopying, setAllowCopying] = useState(true);
  const [allowModifying, setAllowModifying] = useState(false);

  // Metadata state
  const [meta, setMeta] = useState<PdfMetadataFields>({
    title: "",
    author: "",
    subject: "",
    keywords: "",
    creator: "",
    producer: "",
  });

  // Health checker state
  const [health, setHealth] = useState<PdfHealthReport | null>(null);

  // Redact & Sign shared page viewer state
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [pagePreviewUrl, setPagePreviewUrl] = useState<string | null>(null);
  const [boxesByPage, setBoxesByPage] = useState<Record<number, RedactionBoxRatio[]>>({});
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);
  const [stripMetaOnRedact, setStripMetaOnRedact] = useState(true);
  const [confirmRedactOpen, setConfirmRedactOpen] = useState(false);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  // Sign PDF state
  const [sigMode, setSigMode] = useState<"draw" | "type" | "upload">("draw");
  const [typedSig, setTypedSig] = useState("");
  const [sigUploadFile, setSigUploadFile] = useState<File | null>(null);
  const [sigPos, setSigPos] = useState({ xRatio: 0.62, yRatioFromTop: 0.78 });
  const [sigWidthRatio, setSigWidthRatio] = useState(0.24);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);

  const resetAll = () => {
    setFile(null);
    setPageCount(0);
    setPassword("");
    setConfirmPassword("");
    setHealth(null);
    setPagePreviewUrl(null);
    setBoxesByPage({});
    setActivePageIndex(0);
    setResult(null);
    setError(null);
    setProgress(undefined);
  };

  const loadPagePreview = async (f: File, pageIdx: number) => {
    const bytes = new Uint8Array(await f.arrayBuffer());
    const rendered = await renderPdfPageToDataUrl(bytes, pageIdx, 1.3);
    setPagePreviewUrl(rendered.dataUrl);
  };

  const handleFileAccepted = async (accepted: File[]) => {
    const f = accepted[0];
    setFile(f);
    setError(null);
    setResult(null);
    setHealth(null);
    setBoxesByPage({});
    setActivePageIndex(0);

    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      if (mode === "pdf-metadata-editor") {
        const fields = await readPdfMetadata(bytes);
        setMeta(fields);
      } else if (mode === "pdf-health-checker") {
        setBusy(true);
        const report = await analyzePdfHealth(bytes);
        setHealth(report);
        setBusy(false);
      } else if (mode === "redact-pdf" || mode === "sign-pdf") {
        const info = await getPdfInfoAndThumbnails(bytes, 1, 0.2);
        setPageCount(info.pageCount);
        await loadPagePreview(f, 0);
      }
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Could not load PDF file.");
    }
  };

  const goToPage = (nextPageIndex: number) => {
    setActivePageIndex(nextPageIndex);
    if (file) {
      void loadPagePreview(file, nextPageIndex);
    }
  };

  const getRelativePoint = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = previewContainerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const clearDrawPad = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const getSignaturePngBytes = async (): Promise<Uint8Array> => {
    if (sigMode === "upload") {
      if (!sigUploadFile) throw new Error("Upload a PNG or JPG signature image.");
      const url = URL.createObjectURL(sigUploadFile);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error("Could not read signature image."));
          el.src = url;
        });
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext("2d")!.drawImage(img, 0, 0);
        const blob = await new Promise<Blob>((resolve, reject) =>
          c.toBlob((b) => (b ? resolve(b) : reject(new Error("Encode failed"))), "image/png")
        );
        return new Uint8Array(await blob.arrayBuffer());
      } finally {
        URL.revokeObjectURL(url);
      }
    }

    if (sigMode === "type") {
      if (!typedSig.trim()) throw new Error("Type your signature text.");
      const c = document.createElement("canvas");
      c.width = 520;
      c.height = 150;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#101C35";
      ctx.font = "italic 54px Georgia, serif";
      ctx.textBaseline = "middle";
      ctx.fillText(typedSig.trim(), 20, 78, 480);
      const blob = await new Promise<Blob>((resolve, reject) =>
        c.toBlob((b) => (b ? resolve(b) : reject(new Error("Encode failed"))), "image/png")
      );
      return new Uint8Array(await blob.arrayBuffer());
    }

    const canvas = drawCanvasRef.current;
    if (!canvas) throw new Error("Signature pad unavailable.");
    const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
    let hasInk = false;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] > 0) {
        hasInk = true;
        break;
      }
    }
    if (!hasInk) throw new Error("Please draw your signature on the pad first.");
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Encode failed"))), "image/png")
    );
    return new Uint8Array(await blob.arrayBuffer());
  };

  useEffect(() => {
    prewarmPdfJsWorker();
  }, []);

  const runAction = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setProgress(25);
    const startedAt = performance.now();

    try {
      const baseName = stripExtension(file.name);
      const elapsed = () => performance.now() - startedAt;

      if (mode === "protect-pdf") {
        if (password !== confirmPassword) {
          throw new Error("Passwords do not match. Re-enter both fields identically.");
        }
        const res = await runPdfWorkerJob({
          type: "protect",
          buffer: await file.arrayBuffer(),
          options: {
            userPassword: password,
            allowPrinting,
            allowCopying,
            allowModifying,
          },
        });
        setResult({
          blob: new Blob([new Uint8Array(res.bytes!)], { type: "application/pdf" }),
          filename: `${baseName}-protected.pdf`,
          beforeBytes: file.size,
          note: "Password protection added privately on your device.",
          durationMs: elapsed(),
        });
      } else if (mode === "unlock-pdf") {
        const res = await runPdfWorkerJob({
          type: "unlock",
          buffer: await file.arrayBuffer(),
          password,
        });
        setResult({
          blob: new Blob([new Uint8Array(res.bytes!)], { type: "application/pdf" }),
          filename: `${baseName}-unlocked.pdf`,
          beforeBytes: file.size,
          note: "Password protection removed using your valid password.",
          durationMs: elapsed(),
        });
      } else if (mode === "pdf-metadata-editor") {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const out = await updatePdfMetadata(bytes, meta);
        setResult({
          blob: new Blob([new Uint8Array(out)], { type: "application/pdf" }),
          filename: `${baseName}-metadata.pdf`,
          beforeBytes: file.size,
          durationMs: elapsed(),
        });
      } else if (mode === "redact-pdf") {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const out = await redactPdfPermanently(bytes, boxesByPage, stripMetaOnRedact, setProgress);
        setResult({
          blob: new Blob([new Uint8Array(out)], { type: "application/pdf" }),
          filename: `${baseName}-redacted.pdf`,
          beforeBytes: file.size,
          note: "Redacted pages were saved as flat images with all hidden text permanently removed.",
          durationMs: elapsed(),
        });
      } else if (mode === "sign-pdf") {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const sigBytes = await getSignaturePngBytes();
        const out = await placeVisualSignatureOnPdf(bytes, {
          pageIndex: activePageIndex,
          signaturePngBytes: sigBytes,
          xRatio: sigPos.xRatio,
          yRatioFromTop: sigPos.yRatioFromTop,
          widthRatio: sigWidthRatio,
        });
        setResult({
          blob: new Blob([new Uint8Array(out)], { type: "application/pdf" }),
          filename: `${baseName}-signed.pdf`,
          beforeBytes: file.size,
          note: "Visual signature placed on page " + (activePageIndex + 1) + ".",
          durationMs: elapsed(),
        });
      }

      setProgress(100);
      trackToolEvent("tool_completed", { tool_slug: tool.slug, category: tool.category });
      pushToast({
        tone: "success",
        title: `${tool.name} complete`,
        description: "Processed privately right on your device.",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Operation failed.");
      trackToolEvent("tool_failed", { tool_slug: tool.slug, category: tool.category });
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return <SharedResultBar result={result} onReset={resetAll} />;
  }

  const totalRedactionBoxes = Object.values(boxesByPage).reduce((sum, list) => sum + list.length, 0);

  return (
    <div className="space-y-6">
      {!file ? (
        <UploadDropzone
          acceptedExtensions={tool.acceptedExtensions}
          acceptedMimeTypes={tool.acceptedMimeTypes}
          maxRecommendedMb={tool.maxRecommendedMb}
          multiple={false}
          label="Select PDF file"
          onFilesAccepted={(accepted) => void handleFileAccepted(accepted)}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[var(--color-navy)]">{file.name}</h2>
            <Button variant="ghost" size="sm" onClick={resetAll}>
              Change file
            </Button>
          </div>

          {/* Protect / Unlock Password Form */}
          {(mode === "protect-pdf" || mode === "unlock-pdf") && (
            <div className="space-y-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5">
              <div>
                <label htmlFor="pdf-password" className="block text-sm font-semibold text-[var(--color-navy)]">
                  {mode === "protect-pdf" ? "Set open password" : "Enter current PDF password"}
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    id="pdf-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={mode === "protect-pdf" ? "new-password" : "current-password"}
                    className="min-h-11 flex-1 rounded-[4px] border border-[var(--color-border-soft)] bg-white px-3 text-sm"
                    required
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              {mode === "protect-pdf" && (
                <>
                  <div>
                    <label htmlFor="pdf-password-confirm" className="block text-sm font-semibold text-[var(--color-navy)]">
                      Confirm password
                    </label>
                    <input
                      id="pdf-password-confirm"
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      className="mt-1.5 min-h-11 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-3 text-sm"
                      required
                    />
                  </div>
                  <fieldset className="space-y-2 pt-2">
                    <legend className="text-sm font-semibold text-[var(--color-navy)]">Permissions</legend>
                    <div className="flex flex-wrap gap-4">
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={allowPrinting}
                          onChange={(e) => setAllowPrinting(e.target.checked)}
                          className="h-4 w-4 accent-[var(--color-electric-blue)]"
                        />
                        <span>Allow printing</span>
                      </label>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={allowCopying}
                          onChange={(e) => setAllowCopying(e.target.checked)}
                          className="h-4 w-4 accent-[var(--color-electric-blue)]"
                        />
                        <span>Allow text copying</span>
                      </label>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={allowModifying}
                          onChange={(e) => setAllowModifying(e.target.checked)}
                          className="h-4 w-4 accent-[var(--color-electric-blue)]"
                        />
                        <span>Allow editing</span>
                      </label>
                    </div>
                  </fieldset>
                </>
              )}
            </div>
          )}

          {/* Metadata Editor */}
          {mode === "pdf-metadata-editor" && (
            <div className="space-y-4 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-[var(--color-text-muted)]">
                  Inspect or overwrite embedded PDF properties.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setMeta({
                      title: "",
                      author: "",
                      subject: "",
                      keywords: "",
                      creator: "",
                      producer: "",
                    })
                  }
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear all metadata</span>
                  </span>
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(
                  [
                    ["title", "Title"],
                    ["author", "Author"],
                    ["subject", "Subject"],
                    ["keywords", "Keywords (comma-separated)"],
                    ["creator", "Creator Application"],
                    ["producer", "PDF Producer"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label htmlFor={`meta-${key}`} className="block text-sm font-semibold text-[var(--color-navy)]">
                      {label}
                    </label>
                    <input
                      id={`meta-${key}`}
                      type="text"
                      value={meta[key]}
                      onChange={(e) => setMeta((prev) => ({ ...prev, [key]: e.target.value }))}
                      className="mt-1 min-h-11 w-full rounded-[4px] border border-[var(--color-border-soft)] bg-white px-3 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PDF Health Checker Report */}
          {mode === "pdf-health-checker" && health && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
                  <div className="text-xs text-[var(--color-text-muted)]">Structure</div>
                  <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[var(--color-navy)]">
                    {health.structuralValid ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" aria-hidden="true" />
                        <span>Valid PDF</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-4 w-4 text-[var(--color-warning)]" aria-hidden="true" />
                        <span>Issues found</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
                  <div className="text-xs text-[var(--color-text-muted)]">Total Pages</div>
                  <div className="mt-1 text-lg font-bold text-[var(--color-navy)]">{health.pageCount}</div>
                </div>
                <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
                  <div className="text-xs text-[var(--color-text-muted)]">Searchable Pages</div>
                  <div className="mt-1 text-lg font-bold text-[var(--color-royal-blue)]">
                    {health.searchablePages} / {health.pageCount}
                  </div>
                </div>
                <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
                  <div className="text-xs text-[var(--color-text-muted)]">Encryption</div>
                  <div className="mt-1 text-sm font-bold text-[var(--color-navy)]">
                    {health.isEncrypted ? "Password Encrypted" : "Unencrypted"}
                  </div>
                </div>
              </div>

              {health.warnings.length > 0 && (
                <div className="rounded-[12px] border border-[#FDE68A] bg-[var(--color-warning-bg)] p-4 space-y-1.5">
                  <h3 className="text-sm font-bold text-[var(--color-warning-dark)]">Diagnostic Notes</h3>
                  <ul className="list-disc pl-5 text-sm text-[var(--color-navy)] space-y-1">
                    {health.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                  {health.scannedOnlyPages > 0 && (
                    <div className="pt-2">
                      <Link
                        href="/hindi-pdf-text-extractor"
                        className="text-sm font-semibold text-[var(--color-royal-blue)] underline"
                      >
                        Extract text from scanned pages with Hindi &amp; English OCR →
                      </Link>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4">
                  <h3 className="text-sm font-bold text-[var(--color-navy)] mb-2">
                    Fonts Detected ({health.fontsDetected.length})
                  </h3>
                  {health.fontsDetected.length === 0 ? (
                    <p className="text-xs text-[var(--color-text-muted)]">
                      No selectable text fonts found (this PDF may contain only scanned images).
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {health.fontsDetected.map((f) => (
                        <Badge key={f} tone="neutral">
                          {f}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4">
                  <h3 className="text-sm font-bold text-[var(--color-navy)] mb-2">Page Dimensions (pt)</h3>
                  <div className="max-h-36 overflow-y-auto text-xs text-[var(--color-text-muted)] space-y-1">
                    {health.pageDimensions.map((dim) => (
                      <div key={dim.page} className="flex justify-between">
                        <span>Page {dim.page}</span>
                        <span className="font-mono text-[var(--color-navy)]">
                          {dim.widthPt} × {dim.heightPt} pt
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Redact PDF Interactive Canvas */}
          {mode === "redact-pdf" && pagePreviewUrl && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-3.5">
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={activePageIndex <= 0}
                    onClick={() => goToPage(activePageIndex - 1)}
                  >
                    Prev page
                  </Button>
                  <span className="text-sm font-semibold text-[var(--color-navy)]">
                    Page {activePageIndex + 1} of {pageCount}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={activePageIndex >= pageCount - 1}
                    onClick={() => goToPage(activePageIndex + 1)}
                  >
                    Next page
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--color-text-muted)]">
                    {totalRedactionBoxes} box(es) marked
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={(boxesByPage[activePageIndex]?.length ?? 0) === 0}
                    onClick={() =>
                      setBoxesByPage((prev) => ({ ...prev, [activePageIndex]: [] }))
                    }
                  >
                    Clear this page
                  </Button>
                </div>
              </div>

              <p className="text-sm text-[var(--color-text-muted)]">
                Drag across sensitive information on the page preview below to mark redaction regions.
              </p>

              <div className="flex justify-center rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
                <div
                  ref={previewContainerRef}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    const pt = getRelativePoint(e);
                    setDragStart(pt);
                    setDragCurrent(pt);
                  }}
                  onPointerMove={(e) => {
                    if (!dragStart) return;
                    setDragCurrent(getRelativePoint(e));
                  }}
                  onPointerUp={() => {
                    if (dragStart && dragCurrent) {
                      const x = Math.min(dragStart.x, dragCurrent.x);
                      const y = Math.min(dragStart.y, dragCurrent.y);
                      const w = Math.abs(dragCurrent.x - dragStart.x);
                      const h = Math.abs(dragCurrent.y - dragStart.y);
                      if (w > 0.01 && h > 0.01) {
                        setBoxesByPage((prev) => ({
                          ...prev,
                          [activePageIndex]: [...(prev[activePageIndex] ?? []), { x, y, w, h }],
                        }));
                      }
                    }
                    setDragStart(null);
                    setDragCurrent(null);
                  }}
                  className="relative inline-block cursor-crosshair select-none touch-none border border-[var(--color-border-soft)] bg-white"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pagePreviewUrl}
                    alt={`Page ${activePageIndex + 1} redaction canvas`}
                    draggable={false}
                    className="max-h-[20rem] sm:max-h-[32rem] max-w-full w-auto block pointer-events-none"
                  />
                  {(boxesByPage[activePageIndex] ?? []).map((b, idx) => (
                    <div
                      key={idx}
                      aria-hidden="true"
                      className="pointer-events-none absolute bg-black/85 border border-white"
                      style={{
                        left: `${b.x * 100}%`,
                        top: `${b.y * 100}%`,
                        width: `${b.w * 100}%`,
                        height: `${b.h * 100}%`,
                      }}
                    />
                  ))}
                  {dragStart && dragCurrent && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute bg-black/55 border-2 border-[var(--color-electric-blue)]"
                      style={{
                        left: `${Math.min(dragStart.x, dragCurrent.x) * 100}%`,
                        top: `${Math.min(dragStart.y, dragCurrent.y) * 100}%`,
                        width: `${Math.abs(dragCurrent.x - dragStart.x) * 100}%`,
                        height: `${Math.abs(dragCurrent.y - dragStart.y) * 100}%`,
                      }}
                    />
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-navy)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={stripMetaOnRedact}
                  onChange={(e) => setStripMetaOnRedact(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-electric-blue)]"
                />
                <span>Also strip Author, Title, Creator, and Producer metadata from the PDF</span>
              </label>
            </div>
          )}

          {/* Sign PDF Visual Signature */}
          {mode === "sign-pdf" && pagePreviewUrl && (
            <div className="space-y-5">
              <div className="rounded-[12px] border border-[#FDE68A] bg-[var(--color-warning-bg)] p-3.5 text-xs text-[var(--color-warning-dark)] flex items-start gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong>Visual signature only:</strong> Places your drawn, typed, or uploaded signature image onto the page. Not a legally certified digital signature (such as Aadhaar eSign).
                </span>
              </div>

              <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4 space-y-4">
                <Tabs
                  ariaLabel="Signature input method"
                  activeId={sigMode}
                  onChange={setSigMode}
                  tabs={[
                    { id: "draw", label: "Draw Signature" },
                    { id: "type", label: "Type Signature" },
                    { id: "upload", label: "Upload PNG/JPG" },
                  ]}
                />
                {sigMode === "draw" && (
                  <div className="space-y-2">
                    <canvas
                      ref={drawCanvasRef}
                      width={480}
                      height={150}
                      aria-label="Signature drawing pad"
                      onPointerDown={(e) => {
                        const c = drawCanvasRef.current;
                        if (!c) return;
                        c.setPointerCapture(e.pointerId);
                        isDrawingRef.current = true;
                        const r = c.getBoundingClientRect();
                        const ctx = c.getContext("2d")!;
                        ctx.strokeStyle = "#101C35";
                        ctx.lineWidth = 3;
                        ctx.lineCap = "round";
                        ctx.beginPath();
                        ctx.moveTo(((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height);
                      }}
                      onPointerMove={(e) => {
                        if (!isDrawingRef.current || !drawCanvasRef.current) return;
                        const c = drawCanvasRef.current;
                        const r = c.getBoundingClientRect();
                        const ctx = c.getContext("2d")!;
                        ctx.lineTo(((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height);
                        ctx.stroke();
                      }}
                      onPointerUp={() => {
                        isDrawingRef.current = false;
                      }}
                      className="w-full max-w-md h-36 rounded-[8px] border border-[var(--color-border-soft)] bg-white touch-none cursor-crosshair"
                    />
                    <div>
                      <Button variant="ghost" size="sm" onClick={clearDrawPad}>
                        Clear pad
                      </Button>
                    </div>
                  </div>
                )}
                {sigMode === "type" && (
                  <div>
                    <label htmlFor="typed-sig" className="block text-sm font-semibold text-[var(--color-navy)]">
                      Full name for visual signature
                    </label>
                    <input
                      id="typed-sig"
                      type="text"
                      value={typedSig}
                      onChange={(e) => setTypedSig(e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      className="mt-1.5 min-h-11 w-full max-w-md rounded-[4px] border border-[var(--color-border-soft)] bg-white px-3 text-base italic font-serif"
                    />
                  </div>
                )}
                {sigMode === "upload" && (
                  <div>
                    <label htmlFor="upload-sig" className="block text-sm font-semibold text-[var(--color-navy)]">
                      Upload PNG or JPG signature
                    </label>
                    <input
                      id="upload-sig"
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={(e) => setSigUploadFile(e.target.files?.[0] ?? null)}
                      className="mt-1.5 block text-sm"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="sig-size" className="block text-sm font-semibold text-[var(--color-navy)]">
                      Signature width ({Math.round(sigWidthRatio * 100)}% of page)
                    </label>
                    <input
                      id="sig-size"
                      type="range"
                      min={0.1}
                      max={0.45}
                      step={0.02}
                      value={sigWidthRatio}
                      onChange={(e) => setSigWidthRatio(Number(e.target.value))}
                      className="mt-2 w-full accent-[var(--color-electric-blue)]"
                    />
                  </div>
                  <div className="flex items-end gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={activePageIndex <= 0}
                      onClick={() => goToPage(activePageIndex - 1)}
                    >
                      Prev page
                    </Button>
                    <span className="pb-2 text-sm font-semibold text-[var(--color-navy)]">
                      Page {activePageIndex + 1} / {pageCount}
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={activePageIndex >= pageCount - 1}
                      onClick={() => goToPage(activePageIndex + 1)}
                    >
                      Next page
                    </Button>
                  </div>
                </div>
              </div>

              <p className="text-sm text-[var(--color-text-muted)]">
                Click anywhere on Page {activePageIndex + 1} below to position your signature box:
              </p>
              <div className="flex justify-center rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
                <div
                  ref={previewContainerRef}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setSigPos({
                      xRatio: Math.max(0.02, Math.min(0.85, (e.clientX - rect.left) / rect.width)),
                      yRatioFromTop: Math.max(0.02, Math.min(0.9, (e.clientY - rect.top) / rect.height)),
                    });
                  }}
                  className="relative inline-block cursor-pointer border border-[var(--color-border-soft)] bg-white"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pagePreviewUrl}
                    alt={`Page ${activePageIndex + 1} signature placement`}
                    className="max-h-[30rem] w-auto block"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute rounded-[4px] border-2 border-dashed border-[var(--color-electric-blue)] bg-[var(--color-electric-blue)]/15 px-2 py-1 text-[11px] font-bold text-[var(--color-royal-blue)]"
                    style={{
                      left: `${sigPos.xRatio * 100}%`,
                      top: `${sigPos.yRatioFromTop * 100}%`,
                      width: `${sigWidthRatio * 100}%`,
                    }}
                  >
                    Signature
                  </div>
                </div>
              </div>
            </div>
          )}

          {busy && <ProgressBar value={progress} label={`Running ${tool.name}...`} />}
          {error && <ErrorState message={error} onRetry={() => setError(null)} retryLabel="Dismiss" />}

          {mode !== "pdf-health-checker" && (
            <div>
              {mode === "redact-pdf" ? (
                <Button
                  variant="destructive"
                  size="lg"
                  disabled={totalRedactionBoxes === 0 || busy}
                  isLoading={busy}
                  onClick={() => setConfirmRedactOpen(true)}
                  className="w-full sm:w-auto"
                >
                  Apply Permanent Redaction ({totalRedactionBoxes} area{totalRedactionBoxes === 1 ? "" : "s"})
                </Button>
              ) : (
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
              )}
            </div>
          )}

          <ConfirmDialog
            open={confirmRedactOpen}
            title="Apply permanent redaction?"
            description="Redacted pages will be saved as flat images with all hidden text, fonts, and notes permanently removed. Your original file on disk stays untouched."
            confirmLabel="Redact & Download"
            cancelLabel="Keep editing"
            destructive={true}
            onCancel={() => setConfirmRedactOpen(false)}
            onConfirm={() => {
              setConfirmRedactOpen(false);
              void runAction();
            }}
          />
        </div>
      )}
    </div>
  );
}
