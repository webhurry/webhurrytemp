"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Download,
  FileText,
  Maximize2,
  RectangleHorizontal,
  RectangleVertical,
  SlidersHorizontal,
  Sparkles,
  Type,
} from "lucide-react";
import type { ToolDefinition } from "@/lib/tool-types";
import { getOptimalConcurrency, mapWithConcurrency } from "@/lib/processors/concurrency";
import {
  convertExcelToPdf,
  convertPdfToDocx,
  convertPdfToXlsx,
  convertPptToPdf,
  convertWordToPdf,
  type OfficeOrientation,
  type OfficePageSize,
  type ParsedSheetData,
} from "@/lib/processors/office-convert";
import { createPdfFromImages, createPdfFromText } from "@/lib/processors/pdf-core";
import {
  buildHtmlFromExtractedPages,
  convertPdfToImages,
  extractPdfTextPages,
  prewarmPdfJsWorker,
} from "@/lib/processors/pdf-render";
import { normalizeImageFileForPdf } from "@/lib/processors/image-core";
import { createZipBlob } from "@/lib/processors/zip-core";
import { downloadBlob, stripExtension } from "@/lib/utils";
import { UploadDropzone } from "@/components/tools/UploadDropzone";
import { FileList, type ManagedFileItem } from "@/components/tools/FileList";
import { OptionCards } from "@/components/ui/OptionCards";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ErrorState } from "@/components/ui/ErrorState";
import { useToast } from "@/components/ui/Toast";
import { trackToolEvent } from "@/lib/analytics";
import { SharedResultBar, type ProcessedOutput } from "./SharedResultBar";

export function ConvertWorkspace({ tool }: { tool: ToolDefinition }) {
  const { pushToast } = useToast();
  const mode = tool.interactionMode;

  const [files, setFiles] = useState<ManagedFileItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedOutput | null>(null);

  // PDF to image options
  const [scale, setScale] = useState(2);
  const [quality, setQuality] = useState(0.88);
  const [renderedGallery, setRenderedGallery] = useState<Array<{ filename: string; url: string; blob: Blob }>>([]);

  // PDF to text / html output
  const [includePageMarkers, setIncludePageMarkers] = useState(true);
  const [extractedOutput, setExtractedOutput] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Image to PDF options
  const [imgPageSize, setImgPageSize] = useState<"auto" | "A4" | "Letter">("A4");
  const [imgOrientation, setImgOrientation] = useState<"auto" | "portrait" | "landscape">("auto");
  const [imgMargin, setImgMargin] = useState(24);

  // Text to PDF options
  const [textInput, setTextInput] = useState("");
  const [textPageSize, setTextPageSize] = useState<"A4" | "Letter">("A4");
  const [textFont, setTextFont] = useState<"Helvetica" | "TimesRoman" | "Courier">("Helvetica");
  const [textFontSize, setTextFontSize] = useState(12);

  // Office converter options & previews
  const [officePageSize, setOfficePageSize] = useState<OfficePageSize>("A4");
  const [officeOrientation, setOfficeOrientation] = useState<OfficeOrientation>("auto");
  const [pptIncludeNotes, setPptIncludeNotes] = useState(false);
  const [extractedSheets, setExtractedSheets] = useState<ParsedSheetData[]>([]);
  const [officeWarning, setOfficeWarning] = useState<string | null>(null);

  const primaryFile = files[0]?.file ?? null;

  useEffect(() => {
    if (mode.startsWith("pdf-")) prewarmPdfJsWorker();
  }, [mode]);

  const clearGalleryUrls = (items: Array<{ url: string }>) => {
    for (const item of items) URL.revokeObjectURL(item.url);
  };

  const resetAll = () => {
    clearGalleryUrls(renderedGallery);
    setRenderedGallery([]);
    setFiles([]);
    setExtractedOutput(null);
    setExtractedSheets([]);
    setOfficeWarning(null);
    setResult(null);
    setError(null);
    setProgress(undefined);
  };

  const handleFilesAccepted = async (accepted: File[]) => {
    setError(null);
    setResult(null);
    setExtractedOutput(null);
    setExtractedSheets([]);
    setOfficeWarning(null);
    clearGalleryUrls(renderedGallery);
    setRenderedGallery([]);

    if (mode === "text-to-pdf") {
      const f = accepted[0];
      setTextInput(await f.text());
      setFiles([{ id: `${Date.now()}-${f.name}`, file: f }]);
      return;
    }

    if (tool.multipleFiles) {
      setFiles((prev) => [
        ...prev,
        ...accepted.map((file, idx) => ({ id: `${Date.now()}-${idx}-${file.name}`, file })),
      ]);
      return;
    }

    setFiles([{ id: `${Date.now()}-${accepted[0].name}`, file: accepted[0] }]);
  };

  const runConvert = async () => {
    setBusy(true);
    setError(null);
    setProgress(10);
    const startedAt = performance.now();

    try {
      const elapsed = () => performance.now() - startedAt;
      if (mode === "pdf-to-image" && primaryFile) {
        const format =
          tool.slug === "pdf-to-png" ? "png" : tool.slug === "pdf-to-webp" ? "webp" : "jpeg";
        const bytes = new Uint8Array(await primaryFile.arrayBuffer());
        const baseName = stripExtension(primaryFile.name);
        const outputs = await convertPdfToImages(bytes, {
          format,
          scale,
          quality,
          baseName,
          onProgress: setProgress,
        });

        const gallery = outputs.map((o) => ({
          filename: o.filename,
          blob: o.blob,
          url: URL.createObjectURL(o.blob),
        }));
        setRenderedGallery(gallery);

        if (outputs.length === 1) {
          setResult({
            blob: outputs[0].blob,
            filename: outputs[0].filename,
            beforeBytes: primaryFile.size,
            pageCount: 1,
            durationMs: elapsed(),
          });
        } else {
          const zip = await createZipBlob(
            outputs.map((o) => ({ filename: o.filename, data: o.blob }))
          );
          setResult({
            blob: zip,
            filename: `${baseName}-${format}.zip`,
            beforeBytes: primaryFile.size,
            pageCount: outputs.length,
            note: `Rendered ${outputs.length} page(s) to ${format.toUpperCase()}.`,
            durationMs: elapsed(),
          });
        }
      } else if ((mode === "pdf-to-text" || mode === "pdf-to-html") && primaryFile) {
        const bytes = new Uint8Array(await primaryFile.arrayBuffer());
        const baseName = stripExtension(primaryFile.name);
        const extracted = await extractPdfTextPages(bytes, setProgress);

        if (extracted.totalCharacters === 0) {
          throw new Error(
            "No selectable text was found in this PDF (it appears to be scanned images). Try Hindi & English PDF Text Extractor (OCR) instead."
          );
        }

        if (mode === "pdf-to-text") {
          const joined = extracted.pages
            .map((p, i) => (includePageMarkers ? `--- Page ${i + 1} ---\n${p}` : p))
            .join("\n\n");
          setExtractedOutput(joined);
          setResult({
            blob: new Blob([joined], { type: "text/plain;charset=utf-8" }),
            filename: `${baseName}.txt`,
            beforeBytes: primaryFile.size,
            pageCount: extracted.pages.length,
            durationMs: elapsed(),
          });
        } else {
          const html = buildHtmlFromExtractedPages(extracted.pages, baseName);
          setExtractedOutput(html);
          setResult({
            blob: new Blob([html], { type: "text/html;charset=utf-8" }),
            filename: `${baseName}.html`,
            beforeBytes: primaryFile.size,
            pageCount: extracted.pages.length,
            durationMs: elapsed(),
          });
        }
      } else if (mode === "image-to-pdf" && files.length > 0) {
        const beforeBytes = files.reduce((s, item) => s + item.file.size, 0);
        const normalized = await mapWithConcurrency(
          files,
          getOptimalConcurrency(4),
          (item) => normalizeImageFileForPdf(item.file),
          (done, total) => setProgress(Math.round((done / total) * 85))
        );
        const pdfBytes = await createPdfFromImages(normalized, {
          pageSize: imgPageSize,
          orientation: imgOrientation,
          marginPt: imgMargin,
        });
        setResult({
          blob: new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }),
          filename: `${stripExtension(files[0].file.name)}-images.pdf`,
          beforeBytes,
          pageCount: normalized.length,
          durationMs: elapsed(),
        });
      } else if (mode === "text-to-pdf") {
        const pdfBytes = await createPdfFromText(textInput, {
          pageSize: textPageSize,
          fontName: textFont,
          fontSize: textFontSize,
          marginPt: 48,
        });
        const sourceBytes = new TextEncoder().encode(textInput).length;
        setResult({
          blob: new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }),
          filename: primaryFile ? `${stripExtension(primaryFile.name)}.pdf` : "webhurry-text.pdf",
          beforeBytes: Math.max(1, sourceBytes),
          durationMs: elapsed(),
        });
      } else if (mode === "word-to-pdf" && primaryFile) {
        setProgress(35);
        const conv = await convertWordToPdf(primaryFile, { pageSize: officePageSize });
        setOfficeWarning(conv.warning ?? null);
        setResult({
          blob: conv.blob,
          filename: `${stripExtension(primaryFile.name)}.pdf`,
          beforeBytes: primaryFile.size,
          pageCount: conv.pageCount,
          note: conv.warning ?? `Converted Word document into ${conv.pageCount} PDF page(s).`,
          durationMs: elapsed(),
        });
      } else if (mode === "excel-to-pdf" && primaryFile) {
        setProgress(35);
        const conv = await convertExcelToPdf(primaryFile, {
          pageSize: officePageSize,
          orientation: officeOrientation,
        });
        setOfficeWarning(conv.warning ?? null);
        setResult({
          blob: conv.blob,
          filename: `${stripExtension(primaryFile.name)}.pdf`,
          beforeBytes: primaryFile.size,
          pageCount: conv.pageCount,
          note: conv.warning ?? `Rendered ${conv.sheetCount} worksheet(s) across ${conv.pageCount} PDF page(s).`,
          durationMs: elapsed(),
        });
      } else if (mode === "ppt-to-pdf" && primaryFile) {
        setProgress(35);
        const conv = await convertPptToPdf(primaryFile, { includeNotes: pptIncludeNotes });
        setOfficeWarning(conv.warning ?? null);
        setResult({
          blob: conv.blob,
          filename: `${stripExtension(primaryFile.name)}.pdf`,
          beforeBytes: primaryFile.size,
          pageCount: conv.slideCount,
          note: conv.warning ?? `Converted ${conv.slideCount} presentation slide(s) to 16:9 PDF.`,
          durationMs: elapsed(),
        });
      } else if (mode === "pdf-to-word" && primaryFile) {
        const conv = await convertPdfToDocx(primaryFile, setProgress);
        setExtractedOutput(conv.previewText);
        setResult({
          blob: conv.blob,
          filename: `${stripExtension(primaryFile.name)}.docx`,
          beforeBytes: primaryFile.size,
          pageCount: conv.pageCount,
          note: `Exported ${conv.pageCount} page(s) to editable Word (.docx).`,
          durationMs: elapsed(),
        });
      } else if (mode === "pdf-to-excel" && primaryFile) {
        const conv = await convertPdfToXlsx(primaryFile, setProgress);
        setExtractedSheets(conv.sheets);
        setResult({
          blob: conv.blob,
          filename: `${stripExtension(primaryFile.name)}.xlsx`,
          beforeBytes: primaryFile.size,
          pageCount: conv.pageCount,
          note: `Extracted ${conv.sheets.length} Excel worksheet(s) from ${conv.pageCount} PDF page(s).`,
          durationMs: elapsed(),
        });
      }

      setProgress(100);
      trackToolEvent("tool_completed", { tool_slug: tool.slug, category: tool.category });
      pushToast({
        tone: "success",
        title: `${tool.name} complete`,
        description: "Converted locally in your browser.",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Conversion failed.");
      trackToolEvent("tool_failed", { tool_slug: tool.slug, category: tool.category });
    } finally {
      setBusy(false);
    }
  };

  if (mode === "text-to-pdf" && !result) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="text-to-pdf-area" className="text-sm font-semibold text-[var(--color-navy)]">
            Enter or paste text (or load a .txt / .md file)
          </label>
          <label className="min-h-10 inline-flex items-center rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--color-royal-blue)] hover:bg-[var(--color-bg-light)] cursor-pointer">
            Load .txt / .md file
            <input
              type="file"
              accept=".txt,.md,text/plain,text/markdown"
              className="visually-hidden"
              onChange={(e) => e.target.files && void handleFilesAccepted(Array.from(e.target.files))}
            />
          </label>
        </div>

        <textarea
          id="text-to-pdf-area"
          rows={10}
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder="Paste notes, agreements, or plain text here..."
          className="w-full rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4 text-sm text-[var(--color-navy)]"
        />

        <div className="space-y-5 rounded-[16px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)]/75 p-5 shadow-xs">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <OptionCards
              legend="Page Size"
              columns={2}
              mobileColumns={2}
              value={textPageSize}
              onChange={(val) => setTextPageSize(val)}
              options={[
                { value: "A4", label: "A4 Paper", hint: "210 × 297 mm", icon: <FileText className="h-4 w-4" /> },
                { value: "Letter", label: "US Letter", hint: "8.5 × 11 in", icon: <FileText className="h-4 w-4" /> },
              ]}
            />

            <div>
              <label htmlFor="t2p-fontsize" className="block text-xs font-bold uppercase tracking-wider text-[var(--color-navy)]/80">
                Font Size (pt)
              </label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {[10, 12, 14, 16].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setTextFontSize(sz)}
                    className={`min-h-10 rounded-[8px] border px-3 text-xs font-bold wh-transition cursor-pointer ${
                      textFontSize === sz
                        ? "border-[var(--color-royal-blue)] bg-[var(--color-royal-blue)] text-white"
                        : "border-[var(--color-border-soft)] bg-white text-[var(--color-navy)] hover:bg-[var(--color-bg-light)]"
                    }`}
                  >
                    {sz} pt
                  </button>
                ))}
                <input
                  id="t2p-fontsize"
                  type="number"
                  min={8}
                  max={24}
                  value={textFontSize}
                  onChange={(e) => setTextFontSize(Math.max(8, Number(e.target.value) || 12))}
                  className="min-h-10 w-20 rounded-[8px] border border-[var(--color-border-soft)] bg-white px-2.5 text-sm font-semibold text-[var(--color-navy)]"
                />
              </div>
            </div>
          </div>

          <OptionCards
            legend="Font Style"
            columns={3}
            value={textFont}
            onChange={(val) => setTextFont(val)}
            options={[
              { value: "Helvetica", label: "Clean Sans", hint: "Modern & readable", icon: <Type className="h-4 w-4" /> },
              { value: "TimesRoman", label: "Classic Serif", hint: "Formal letters", icon: <Type className="h-4 w-4" /> },
              { value: "Courier", label: "Monospace", hint: "Code & notes", icon: <Type className="h-4 w-4" /> },
            ]}
          />
        </div>

        {error && <ErrorState message={error} onRetry={() => setError(null)} retryLabel="Dismiss" />}

        <Button
          variant="primary"
          size="lg"
          disabled={!textInput.trim() || busy}
          isLoading={busy}
          onClick={() => void runConvert()}
          className="w-full sm:w-auto"
        >
          Generate PDF
        </Button>
      </div>
    );
  }

  if (result) {
    return (
      <div className="space-y-5">
        <SharedResultBar result={result} onReset={resetAll} />

        {extractedOutput !== null && (
          <div className="space-y-2 rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[var(--color-navy)]">Extracted Preview</h3>
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(extractedOutput);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                <span className="inline-flex items-center gap-1.5">
                  {copied ? <Check className="h-4 w-4 text-[var(--color-success)]" /> : <Copy className="h-4 w-4" />}
                  <span>{copied ? "Copied" : "Copy output"}</span>
                </span>
              </Button>
            </div>
            <textarea
              readOnly
              rows={10}
              aria-label="Extracted output preview"
              value={extractedOutput}
              className="w-full rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-3 font-mono text-xs text-[var(--color-navy)]"
            />
          </div>
        )}

        {extractedSheets.length > 0 && (
          <div className="space-y-3 rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[var(--color-navy)]">
                Extracted Excel Sheet Preview ({extractedSheets[0].name})
              </h3>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const csv = extractedSheets[0].rows
                    .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
                    .join("\n");
                  downloadBlob(
                    new Blob([csv], { type: "text/csv;charset=utf-8" }),
                    `${stripExtension(result.filename)}.csv`
                  );
                }}
              >
                Download CSV Copy
              </Button>
            </div>
            <div className="max-h-72 overflow-auto rounded-[8px] border border-[var(--color-border-soft)]">
              <table className="min-w-full border-collapse text-xs">
                <tbody>
                  {extractedSheets[0].rows.slice(0, 25).map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className={
                        rIdx === 0
                          ? "bg-[var(--color-bg-light)] font-bold text-[var(--color-navy)]"
                          : "border-t border-[var(--color-border-soft)]"
                      }
                    >
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="whitespace-nowrap px-2.5 py-1.5 text-[var(--color-navy)]">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {officeWarning && (
          <div className="rounded-[10px] border border-amber-500/40 bg-[var(--color-bg-light)] px-3.5 py-2.5 text-xs text-[var(--color-navy)]">
            {officeWarning}
          </div>
        )}

        {renderedGallery.length > 1 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[var(--color-navy)]">
              Individual Page Downloads ({renderedGallery.length})
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {renderedGallery.map((item) => (
                <div
                  key={item.filename}
                  className="flex flex-col items-center rounded-[12px] border border-[var(--color-border-soft)] bg-white p-2.5"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt={item.filename}
                    className="h-28 w-auto rounded-[6px] object-contain"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => downloadBlob(item.blob, item.filename)}
                    className="mt-2 w-full text-xs"
                  >
                    <span className="inline-flex items-center gap-1 truncate">
                      <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.filename}</span>
                    </span>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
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
          onFilesAccepted={(accepted) => void handleFilesAccepted(accepted)}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[var(--color-navy)]">
              {tool.multipleFiles ? `${files.length} image(s) queued` : primaryFile?.name}
            </h2>
            <div className="flex flex-wrap gap-2">
              {tool.multipleFiles && (
                <label className="min-h-10 inline-flex items-center rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3.5 py-2 text-sm font-semibold text-[var(--color-royal-blue)] hover:bg-[var(--color-bg-light)] cursor-pointer">
                  + Add more images
                  <input
                    type="file"
                    accept={tool.acceptedExtensions.join(",")}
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

          {tool.multipleFiles && (
            <FileList
              items={files}
              reorderable={true}
              onReorder={setFiles}
              onRemove={(id) => setFiles((prev) => prev.filter((item) => item.id !== id))}
            />
          )}

          {mode === "pdf-to-image" && (
            <div className="space-y-5 rounded-[16px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)]/75 p-5 shadow-xs">
              <OptionCards
                legend="Image Clarity"
                columns={3}
                mobileColumns={3}
                value={String(scale)}
                onChange={(val) => setScale(Number(val))}
                options={[
                  { value: "1", label: "Standard (1x)", hint: "Fast · 72 DPI", icon: <Sparkles className="h-4 w-4" /> },
                  { value: "2", label: "High Clarity (2x)", hint: "Sharp text · 144 DPI", icon: <Sparkles className="h-4 w-4" /> },
                  { value: "3", label: "Print Sharp (3x)", hint: "Ultra HD · 216 DPI", icon: <Maximize2 className="h-4 w-4" /> },
                ]}
              />

              {tool.slug !== "pdf-to-png" && (
                <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="p2i-quality" className="text-sm font-bold text-[var(--color-navy)]">
                      Image Quality
                    </label>
                    <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-extrabold text-[var(--color-royal-blue)]">
                      {Math.round(quality * 100)}%
                    </span>
                  </div>
                  <input
                    id="p2i-quality"
                    type="range"
                    min={0.4}
                    max={0.98}
                    step={0.04}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="wh-range mt-3 w-full"
                  />
                </div>
              )}
            </div>
          )}

          {mode === "pdf-to-text" && (
            <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-navy)] cursor-pointer">
              <input
                type="checkbox"
                checked={includePageMarkers}
                onChange={(e) => setIncludePageMarkers(e.target.checked)}
                className="h-4 w-4 accent-[var(--color-electric-blue)]"
              />
              <span>Include &ldquo;--- Page N ---&rdquo; markers between pages</span>
            </label>
          )}

          {(mode === "word-to-pdf" || mode === "excel-to-pdf") && (
            <div className="space-y-4 rounded-[16px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)]/75 p-5 shadow-xs">
              <OptionCards
                legend="PDF Page Size"
                columns={2}
                mobileColumns={2}
                value={officePageSize}
                onChange={(val) => setOfficePageSize(val)}
                options={[
                  { value: "A4", label: "A4 Paper", hint: "210 × 297 mm", icon: <FileText className="h-4 w-4" /> },
                  { value: "Letter", label: "US Letter", hint: "8.5 × 11 in", icon: <FileText className="h-4 w-4" /> },
                ]}
              />
              {mode === "excel-to-pdf" && (
                <OptionCards
                  legend="Sheet Orientation"
                  columns={3}
                  mobileColumns={3}
                  value={officeOrientation}
                  onChange={(val) => setOfficeOrientation(val)}
                  options={[
                    { value: "auto", label: "Auto Fit", hint: "Landscape for wide tables", icon: <Sparkles className="h-4 w-4" /> },
                    { value: "portrait", label: "Portrait", hint: "Tall pages", icon: <RectangleVertical className="h-4 w-4" /> },
                    { value: "landscape", label: "Landscape", hint: "Wide columns", icon: <RectangleHorizontal className="h-4 w-4" /> },
                  ]}
                />
              )}
            </div>
          )}

          {mode === "ppt-to-pdf" && (
            <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-navy)] cursor-pointer">
              <input
                type="checkbox"
                checked={pptIncludeNotes}
                onChange={(e) => setPptIncludeNotes(e.target.checked)}
                className="h-4 w-4 accent-[var(--color-electric-blue)]"
              />
              <span>Include speaker notes below slides</span>
            </label>
          )}

          {mode === "image-to-pdf" && (
            <div className="space-y-4 sm:space-y-5 rounded-[16px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)]/75 p-4 sm:p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-soft)] pb-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-[var(--color-royal-blue)]" aria-hidden="true" />
                  <h3 className="text-sm font-extrabold text-[var(--color-navy)]">PDF Layout &amp; Page Setup</h3>
                </div>
                <span className="rounded-full border border-[var(--color-border-soft)] bg-white px-2.5 py-0.5 text-[11px] sm:text-xs font-bold text-[var(--color-royal-blue)]">
                  {imgPageSize === "auto" ? "Fit Image" : imgPageSize} ·{" "}
                  {imgOrientation === "auto"
                    ? "Auto"
                    : imgOrientation === "portrait"
                    ? "Portrait"
                    : "Landscape"}{" "}
                  · {imgMargin === 0 ? "No margin" : `${imgMargin} pt margin`}
                </span>
              </div>

              <OptionCards
                legend="Page Size"
                columns={3}
                mobileColumns={3}
                value={imgPageSize}
                onChange={(val) => setImgPageSize(val)}
                options={[
                  { value: "auto", label: "Fit Image", hint: "Matches photo size", icon: <Maximize2 className="h-4 w-4" /> },
                  { value: "A4", label: "A4", hint: "210 × 297 mm", icon: <FileText className="h-4 w-4" /> },
                  { value: "Letter", label: "US Letter", hint: "8.5 × 11 in", icon: <FileText className="h-4 w-4" /> },
                ]}
              />

              <OptionCards
                legend="Orientation"
                columns={3}
                mobileColumns={3}
                value={imgOrientation}
                onChange={(val) => setImgOrientation(val)}
                options={[
                  { value: "auto", label: "Auto", hint: "Smart per photo", icon: <Sparkles className="h-4 w-4" /> },
                  { value: "portrait", label: "Portrait", hint: "Vertical page", icon: <RectangleVertical className="h-4 w-4" /> },
                  { value: "landscape", label: "Landscape", hint: "Wide page", icon: <RectangleHorizontal className="h-4 w-4" /> },
                ]}
              />

              <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="i2p-margin" className="text-xs font-bold uppercase tracking-wider text-[var(--color-navy)]/80">
                    Page Margin
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: "None", value: 0 },
                      { label: "Small", value: 12 },
                      { label: "Medium", value: 24 },
                      { label: "Wide", value: 42 },
                    ].map((preset) => (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => setImgMargin(preset.value)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-bold wh-transition cursor-pointer ${
                          imgMargin === preset.value
                            ? "border-[var(--color-royal-blue)] bg-[var(--color-royal-blue)] text-white"
                            : "border-[var(--color-border-soft)] bg-[var(--color-bg-light)]/60 text-[var(--color-navy)] hover:border-[var(--color-electric-blue)]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                    <span className="ml-1 rounded-full bg-[#EFF6FF] px-2.5 py-1 text-xs font-extrabold text-[var(--color-royal-blue)]">
                      {imgMargin} pt
                    </span>
                  </div>
                </div>
                <input
                  id="i2p-margin"
                  type="range"
                  min={0}
                  max={72}
                  step={6}
                  value={imgMargin}
                  onChange={(e) => setImgMargin(Number(e.target.value))}
                  className="wh-range w-full"
                />
              </div>
            </div>
          )}

          {busy && <ProgressBar value={progress} label={`Running ${tool.name}...`} />}
          {error && <ErrorState message={error} onRetry={() => setError(null)} retryLabel="Dismiss" />}

          <Button
            variant="primary"
            size="lg"
            isLoading={busy}
            disabled={busy}
            onClick={() => void runConvert()}
            className="w-full sm:w-auto"
          >
            {tool.name}
          </Button>
        </div>
      )}
    </div>
  );
}
