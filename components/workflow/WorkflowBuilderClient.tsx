"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, Check, Play, RotateCcw, ShieldCheck } from "lucide-react";
import { combineMixedCertificatesToPdf } from "@/lib/processors/pdf-core";
import { getOptimalConcurrency, mapWithConcurrency } from "@/lib/processors/concurrency";
import { compressPdfWithPreset, prewarmPdfJsWorker } from "@/lib/processors/pdf-render";
import { normalizeImageFileForPdf } from "@/lib/processors/image-core";
import { runPdfWorkerJob } from "@/lib/workers/run-pdf-worker";
import { trackToolEvent } from "@/lib/analytics";
import { UploadDropzone } from "@/components/tools/UploadDropzone";
import { FileList, type ManagedFileItem } from "@/components/tools/FileList";
import { StepIndicator, type StepItem } from "@/components/tools/StepIndicator";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ErrorState } from "@/components/ui/ErrorState";
import { useToast } from "@/components/ui/Toast";
import { SharedResultBar, type ProcessedOutput } from "@/components/workspaces/SharedResultBar";

type StageIndex = 0 | 1 | 2 | 3;

export function WorkflowBuilderClient() {
  const { pushToast } = useToast();
  const [stage, setStage] = useState<StageIndex>(0);
  const [items, setItems] = useState<ManagedFileItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedOutput | null>(null);

  // Pipeline steps
  const [enableA4Resize, setEnableA4Resize] = useState(true);
  const [enablePageNumbers, setEnablePageNumbers] = useState(true);
  const [pageNumberFormat, setPageNumberFormat] = useState<"number" | "page-n" | "page-n-of-total">(
    "page-n-of-total"
  );
  const [enableWatermark, setEnableWatermark] = useState(false);
  const [watermarkText, setWatermarkText] = useState("DRAFT");
  const [enableCompress, setEnableCompress] = useState(false);
  const [compressMode, setCompressMode] = useState<"email" | "web" | "print" | "structural">("email");
  const [enableProtect, setEnableProtect] = useState(false);
  const [password, setPassword] = useState("");

  useEffect(() => {
    prewarmPdfJsWorker();
  }, []);

  const steps: StepItem[] = [
    {
      id: "upload",
      label: "1. Add Files",
      status: stage > 0 ? "done" : "current",
    },
    {
      id: "arrange",
      label: "2. Arrange Order",
      status: stage > 1 ? "done" : stage === 1 ? "current" : "upcoming",
    },
    {
      id: "configure",
      label: "3. Chain Tools",
      status: stage > 2 ? "done" : stage === 2 ? "current" : "upcoming",
    },
    {
      id: "download",
      label: "4. Run & Download",
      status: result ? "done" : stage === 3 ? "current" : "upcoming",
    },
  ];

  const handleFilesAccepted = (accepted: File[]) => {
    setError(null);
    const next = accepted.map((file, idx) => ({
      id: `wf-${Date.now()}-${idx}-${file.name}`,
      file,
    }));
    setItems((prev) => [...prev, ...next]);
    if (stage === 0) setStage(1);
  };

  const applyTemplate = (preset: "images-pack" | "merge-watermark-lock" | "exam-bundle") => {
    if (preset === "images-pack") {
      setEnableA4Resize(true);
      setEnablePageNumbers(true);
      setEnableWatermark(false);
      setEnableCompress(false);
      setCompressMode("email");
      setEnableProtect(false);
    } else if (preset === "merge-watermark-lock") {
      setEnableA4Resize(false);
      setEnablePageNumbers(true);
      setEnableWatermark(true);
      setEnableCompress(false);
      setEnableProtect(true);
    } else {
      setEnableA4Resize(true);
      setEnablePageNumbers(false);
      setEnableWatermark(false);
      setEnableCompress(false);
      setCompressMode("web");
      setEnableProtect(false);
    }
    pushToast({
      tone: "info",
      title: "Workflow preset applied",
      description: "You can customize any step below.",
    });
  };

  const runPipeline = async () => {
    if (items.length === 0) return;
    setBusy(true);
    setError(null);
    setStage(3);
    setProgress(5);

    const startedAt = performance.now();

    try {
      const beforeBytes = items.reduce((sum, item) => sum + item.file.size, 0);
      let activeStepCount = 1;

      setStatusLabel("Step 1: Converting and combining files in parallel...");
      const mixedInputs = await mapWithConcurrency(
        items,
        getOptimalConcurrency(4),
        async (item) => {
          const f = item.file;
          if (f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")) {
            return { kind: "pdf" as const, bytes: new Uint8Array(await f.arrayBuffer()) };
          }
          const norm = await normalizeImageFileForPdf(f);
          return { kind: "image" as const, bytes: norm.bytes, mime: norm.mime };
        },
        (done, total) => setProgress(5 + Math.round((done / total) * 25))
      );

      let pdfBytes = await combineMixedCertificatesToPdf(mixedInputs, enableA4Resize);

      if (enableA4Resize) {
        activeStepCount += 1;
        setStatusLabel("Normalizing pages to A4 in worker...");
        const r = await runPdfWorkerJob({
          type: "resize",
          buffer: pdfBytes.slice().buffer,
          targetSize: "A4",
          orientation: "portrait",
        });
        pdfBytes = r.bytes!;
      }
      setProgress(48);

      if (enablePageNumbers) {
        activeStepCount += 1;
        setStatusLabel("Stamping page numbers in worker...");
        const r = await runPdfWorkerJob({
          type: "page-numbers",
          buffer: pdfBytes.slice().buffer,
          options: {
            position: "bottom-center",
            format: pageNumberFormat,
            startFromPage: 1,
            startNumber: 1,
            fontSize: 11,
            margin: 24,
          },
        });
        pdfBytes = r.bytes!;
      }
      setProgress(62);

      if (enableWatermark) {
        activeStepCount += 1;
        setStatusLabel("Applying watermark in worker...");
        const r = await runPdfWorkerJob({
          type: "watermark",
          buffer: pdfBytes.slice().buffer,
          options: {
            type: "text",
            text: watermarkText.trim() || "CONFIDENTIAL",
            opacity: 0.24,
            rotationDeg: 45,
            fontSize: 42,
            tiled: false,
          },
        });
        pdfBytes = r.bytes!;
      }
      setProgress(76);

      if (enableCompress) {
        activeStepCount += 1;
        setStatusLabel("Compressing output PDF...");
        const compressed = await compressPdfWithPreset(pdfBytes, compressMode, (pct) =>
          setProgress(76 + Math.round(pct * 0.16))
        );
        pdfBytes = compressed.bytes;
      }
      setProgress(92);

      if (enableProtect) {
        if (password.length < 3) {
          throw new Error("Enter a protection password of at least 3 characters (or disable encryption).");
        }
        activeStepCount += 1;
        setStatusLabel("Locking final PDF with password...");
        const r = await runPdfWorkerJob({
          type: "protect",
          buffer: pdfBytes.slice().buffer,
          options: {
            userPassword: password,
            allowPrinting: true,
            allowCopying: true,
          },
        });
        pdfBytes = r.bytes!;
      }

      setProgress(100);
      setResult({
        blob: new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }),
        filename: "webhurry-workflow-output.pdf",
        beforeBytes,
        note: `Completed ${activeStepCount} step(s) cleanly on your device without extra downloads.`,
        durationMs: performance.now() - startedAt,
      });

      trackToolEvent("workflow_completed", { step_count: activeStepCount });
      pushToast({
        tone: "success",
        title: "Workflow completed",
        description: "All steps finished safely on your device.",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Workflow execution failed.");
      setStage(2);
    } finally {
      setBusy(false);
    }
  };

  const resetWorkflow = () => {
    setItems([]);
    setResult(null);
    setError(null);
    setProgress(0);
    setStage(0);
  };

  return (
    <div className="space-y-6">
      <StepIndicator steps={steps} />

      <Card padding="lg" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-soft)] pb-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-success-dark)]">
            <ShieldCheck className="h-4 w-4 text-[var(--color-success)]" aria-hidden="true" />
            <span>Your files stay on your device — nothing is re-uploaded between steps</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => applyTemplate("images-pack")}>
              Preset: Images → Number → Compress
            </Button>
            <Button variant="secondary" size="sm" onClick={() => applyTemplate("merge-watermark-lock")}>
              Preset: Merge → Watermark → Lock
            </Button>
          </div>
        </div>

        {result ? (
          <SharedResultBar result={result} onReset={resetWorkflow} />
        ) : (
          <>
            {stage === 0 && (
              <UploadDropzone
                acceptedExtensions={[".pdf", ".jpg", ".jpeg", ".png", ".webp", ".heic"]}
                acceptedMimeTypes={[
                  "application/pdf",
                  "image/jpeg",
                  "image/png",
                  "image/webp",
                  "image/heic",
                ]}
                maxRecommendedMb={120}
                multiple={true}
                label="Drop PDFs and/or images to start your workflow"
                onFilesAccepted={handleFilesAccepted}
              />
            )}

            {stage === 1 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="wh-h4">Arrange input files ({items.length})</h2>
                  <div className="flex flex-wrap gap-2">
                    <label className="min-h-10 inline-flex items-center rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3.5 py-2 text-sm font-semibold text-[var(--color-royal-blue)] hover:bg-[var(--color-bg-light)] cursor-pointer">
                      + Add more files
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp,.heic"
                        multiple
                        className="visually-hidden"
                        onChange={(e) =>
                          e.target.files && handleFilesAccepted(Array.from(e.target.files))
                        }
                      />
                    </label>
                    <Button variant="ghost" size="sm" onClick={resetWorkflow}>
                      <span className="inline-flex items-center gap-1">
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>Clear</span>
                      </span>
                    </Button>
                  </div>
                </div>

                <FileList
                  items={items}
                  reorderable={true}
                  onReorder={setItems}
                  onRemove={(id) => {
                    const next = items.filter((item) => item.id !== id);
                    setItems(next);
                    if (next.length === 0) setStage(0);
                  }}
                />

                <div className="flex justify-end">
                  <Button variant="primary" size="lg" onClick={() => setStage(2)}>
                    <span className="inline-flex items-center gap-2">
                      <span>Configure Pipeline Steps</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </Button>
                </div>
              </div>
            )}

            {stage === 2 && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="wh-h4">Choose processing steps to chain ({items.length} input file{items.length === 1 ? "" : "s"})</h2>
                  <Button variant="ghost" size="sm" onClick={() => setStage(1)}>
                    ← Back to file order
                  </Button>
                </div>

                <div className="space-y-3">
                  <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-navy)]">
                      <Check className="h-4 w-4 text-[var(--color-success)]" aria-hidden="true" />
                      <span>Step 1 (Required): Combine inputs into one PDF document</span>
                    </div>
                  </div>

                  <label className="flex items-start gap-3 rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enableA4Resize}
                      onChange={(e) => setEnableA4Resize(e.target.checked)}
                      className="mt-1 h-4 w-4 accent-[var(--color-electric-blue)]"
                    />
                    <div>
                      <div className="text-sm font-semibold text-[var(--color-navy)]">
                        Step 2: Normalize all pages to A4 Portrait
                      </div>
                      <div className="text-xs text-[var(--color-text-muted)]">
                        Uniformly scales mixed image sizes and PDFs onto standard A4 pages.
                      </div>
                    </div>
                  </label>

                  <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4 space-y-3">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enablePageNumbers}
                        onChange={(e) => setEnablePageNumbers(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-[var(--color-electric-blue)]"
                      />
                      <div>
                        <div className="text-sm font-semibold text-[var(--color-navy)]">
                          Step 3: Add Page Numbers
                        </div>
                        <div className="text-xs text-[var(--color-text-muted)]">
                          Stamps clean footer numbers across all pages.
                        </div>
                      </div>
                    </label>
                    {enablePageNumbers && (
                      <div className="pl-7">
                        <label htmlFor="wf-num-fmt" className="block text-xs font-semibold text-[var(--color-navy)]">
                          Number format
                        </label>
                        <select
                          id="wf-num-fmt"
                          value={pageNumberFormat}
                          onChange={(e) => setPageNumberFormat(e.target.value as typeof pageNumberFormat)}
                          className="wh-select mt-1 min-h-10 px-3 text-sm"
                        >
                          <option value="page-n-of-total">Page 1 of N</option>
                          <option value="page-n">Page 1</option>
                          <option value="number">1, 2, 3...</option>
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4 space-y-3">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enableWatermark}
                        onChange={(e) => setEnableWatermark(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-[var(--color-electric-blue)]"
                      />
                      <div>
                        <div className="text-sm font-semibold text-[var(--color-navy)]">
                          Step 4: Stamp Text Watermark
                        </div>
                        <div className="text-xs text-[var(--color-text-muted)]">
                          Adds a diagonal translucent watermark across each page.
                        </div>
                      </div>
                    </label>
                    {enableWatermark && (
                      <div className="pl-7">
                        <label htmlFor="wf-wm-text" className="block text-xs font-semibold text-[var(--color-navy)]">
                          Watermark label
                        </label>
                        <input
                          id="wf-wm-text"
                          type="text"
                          value={watermarkText}
                          onChange={(e) => setWatermarkText(e.target.value)}
                          className="mt-1 min-h-10 w-full max-w-xs rounded-[4px] border border-[var(--color-border-soft)] px-3 text-sm"
                        />
                      </div>
                    )}
                  </div>

                  <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4 space-y-3">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enableCompress}
                        onChange={(e) => setEnableCompress(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-[var(--color-electric-blue)]"
                      />
                      <div>
                        <div className="text-sm font-semibold text-[var(--color-navy)]">
                          Step 5: Compress PDF
                        </div>
                        <div className="text-xs text-[var(--color-text-muted)]">
                          Reduces final PDF file size using smart presets.
                        </div>
                      </div>
                    </label>
                    {enableCompress && (
                      <div className="pl-7">
                        <label htmlFor="wf-comp-mode" className="block text-xs font-semibold text-[var(--color-navy)]">
                          Compression preset
                        </label>
                        <select
                          id="wf-comp-mode"
                          value={compressMode}
                          onChange={(e) => setCompressMode(e.target.value as typeof compressMode)}
                          className="wh-select mt-1 min-h-10 px-3 text-sm"
                        >
                          <option value="email">Email Attachment (≤10MB)</option>
                          <option value="web">Web Compact</option>
                          <option value="print">Print Quality</option>
                          <option value="structural">Keep Text Sharp</option>
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4 space-y-3">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enableProtect}
                        onChange={(e) => setEnableProtect(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-[var(--color-electric-blue)]"
                      />
                      <div>
                        <div className="text-sm font-semibold text-[var(--color-navy)]">
                          Step 6: Lock with Password
                        </div>
                        <div className="text-xs text-[var(--color-text-muted)]">
                          Protects the final PDF privately right on your device.
                        </div>
                      </div>
                    </label>
                    {enableProtect && (
                      <div className="pl-7">
                        <label htmlFor="wf-pwd" className="block text-xs font-semibold text-[var(--color-navy)]">
                          Open password
                        </label>
                        <input
                          id="wf-pwd"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          autoComplete="new-password"
                          className="mt-1 min-h-10 w-full max-w-xs rounded-[4px] border border-[var(--color-border-soft)] px-3 text-sm"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {error && <ErrorState message={error} onRetry={() => setError(null)} retryLabel="Dismiss" />}

                <div className="flex flex-wrap justify-between gap-3 pt-2">
                  <Button variant="secondary" size="md" onClick={() => setStage(1)}>
                    ← Back
                  </Button>
                  <Button
                    variant="primary"
                    size="lg"
                    isLoading={busy}
                    onClick={() => void runPipeline()}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Play className="h-4 w-4" aria-hidden="true" />
                      <span>Run Workflow</span>
                    </span>
                  </Button>
                </div>
              </div>
            )}

            {stage === 3 && !result && (
              <div className="space-y-4 py-6">
                <ProgressBar value={progress} label={statusLabel || "Running workflow..."} />
                {error && <ErrorState message={error} onRetry={() => setStage(2)} retryLabel="Adjust steps" />}
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
