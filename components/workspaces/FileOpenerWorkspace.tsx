"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Download,
  FileArchive,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Music,
  Plus,
  Presentation,
  Search,
  Smartphone,
  Video,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { ToolDefinition } from "@/lib/tool-types";
import { usePwa } from "@/lib/pwa";
import {
  extractZipEntryAsFile,
  inspectAndParseUniversalFile,
  type UniversalPreviewData,
} from "@/lib/processors/file-opener";
import type { ParsedDocxImage } from "@/lib/processors/office-convert";
import {
  getPdfInfoAndThumbnails,
  prewarmPdfJsWorker,
  renderPdfPageToDataUrl,
} from "@/lib/processors/pdf-render";
import { downloadBlob, formatBytes } from "@/lib/utils";
import { trackToolEvent } from "@/lib/analytics";
import { UploadDropzone } from "@/components/tools/UploadDropzone";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useToast } from "@/components/ui/Toast";

interface OpenTab {
  id: string;
  file: File;
  preview: UniversalPreviewData;
}

function EmbeddedImagePreview({ image }: { image: ParsedDocxImage }) {
  const url = useMemo(() => {
    const blob = new Blob([new Uint8Array(image.bytes)], { type: image.mimeType });
    return URL.createObjectURL(blob);
  }, [image]);

  useEffect(() => {
    return () => URL.revokeObjectURL(url);
  }, [url]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={image.filename}
      className="my-2 max-h-72 max-w-full rounded-[8px] border border-[var(--color-border-soft)] object-contain"
    />
  );
}

function columnIndexToLetter(index: number): string {
  let col = "";
  let n = index;
  while (n >= 0) {
    col = String.fromCharCode((n % 26) + 65) + col;
    n = Math.floor(n / 26) - 1;
  }
  return col;
}

function isNumericCell(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  return /^[+-]?[\d,]+(\.\d+)?%?$/.test(trimmed);
}

function TabIcon({ kind }: { kind: UniversalPreviewData["kind"] }) {
  switch (kind) {
    case "pdf":
    case "docx":
      return <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case "spreadsheet":
      return <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case "pptx":
      return <Presentation className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case "image":
      return <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case "audio":
      return <Music className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case "video":
      return <Video className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case "zip":
      return <FileArchive className="h-4 w-4 shrink-0" aria-hidden="true" />;
    default:
      return <FileCode2 className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
}

export function FileOpenerWorkspace({ tool }: { tool: ToolDefinition }) {
  const { pushToast } = useToast();
  const { isNativeAndroidApp, openInstallPopup } = usePwa();

  const [tabs, setTabs] = useState<OpenTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Interactive viewer state per active file
  const [zoomPct, setZoomPct] = useState(100);
  const [copiedText, setCopiedText] = useState(false);

  // PDF viewer state
  const [pdfPageCount, setPdfPageCount] = useState(0);
  const [pdfPageIndex, setPdfPageIndex] = useState(0);
  const [pdfPageImgUrl, setPdfPageImgUrl] = useState<string | null>(null);
  const [pdfLoadingPage, setPdfLoadingPage] = useState(false);

  // Spreadsheet viewer state
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [sheetSearch, setSheetSearch] = useState("");

  // PPTX slide viewer state
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  // HTML / JSON view mode
  const [prettyView, setPrettyView] = useState(true);
  const tabSeqRef = useRef(0);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0] ?? null,
    [tabs, activeTabId]
  );

  // Object URL for native image / audio / video preview
  const mediaObjectUrl = useMemo(() => {
    if (!activeTab) return null;
    if (
      activeTab.preview.kind === "image" ||
      activeTab.preview.kind === "audio" ||
      activeTab.preview.kind === "video"
    ) {
      return URL.createObjectURL(activeTab.file);
    }
    return null;
  }, [activeTab]);

  useEffect(() => {
    return () => {
      if (mediaObjectUrl) URL.revokeObjectURL(mediaObjectUrl);
    };
  }, [mediaObjectUrl]);

  const selectTab = useCallback((id: string | null) => {
    setActiveTabId(id);
    setZoomPct(100);
    setActiveSheetIdx(0);
    setSheetSearch("");
    setActiveSlideIdx(0);
    setPdfPageIndex(0);
    setPdfPageCount(0);
    setPdfPageImgUrl(null);
    setPrettyView(true);
  }, []);

  // Load PDF metadata & page 1 when a PDF tab is selected
  useEffect(() => {
    if (!activeTab || activeTab.preview.kind !== "pdf") return;
    let cancelled = false;
    prewarmPdfJsWorker();

    void (async () => {
      setPdfLoadingPage(true);
      try {
        const bytes = new Uint8Array(await activeTab.file.arrayBuffer());
        const info = await getPdfInfoAndThumbnails(bytes, 1, 0.35);
        if (cancelled) return;
        setPdfPageCount(info.pageCount);
        const rendered = await renderPdfPageToDataUrl(bytes, pdfPageIndex, Math.max(1.2, (zoomPct / 100) * 1.5));
        if (cancelled) return;
        setPdfPageImgUrl(rendered.dataUrl);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not render PDF page preview.");
        }
      } finally {
        if (!cancelled) setPdfLoadingPage(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeTab, pdfPageIndex, zoomPct]);

  const openFiles = useCallback(
    async (incoming: File[]) => {
      if (incoming.length === 0) return;
      setBusy(true);
      setError(null);
      try {
        const parsedTabs: OpenTab[] = [];
        for (let i = 0; i < incoming.length; i++) {
          const f = incoming[i];
          const preview = await inspectAndParseUniversalFile(f);
          tabSeqRef.current += 1;
          parsedTabs.push({
            id: `tab-${tabSeqRef.current}-${f.name}`,
            file: f,
            preview,
          });
        }
        setTabs((prev) => [...prev, ...parsedTabs]);
        selectTab(parsedTabs[0].id);
        trackToolEvent("tool_completed", { tool_slug: tool.slug, category: tool.category });
        pushToast({
          tone: "success",
          title: `Opened ${parsedTabs.length} file${parsedTabs.length > 1 ? "s" : ""}`,
          description: parsedTabs[0].preview.detectedLabel,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to open file in browser.");
        trackToolEvent("tool_failed", { tool_slug: tool.slug, category: tool.category });
      } finally {
        setBusy(false);
      }
    },
    [pushToast, selectTab, tool.category, tool.slug]
  );

  // OS "Open with Webhurry" LaunchQueue + Android Web Share Target incoming queue
  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. OS File Handling API (Windows/macOS/Android installed PWA "Open with -> Webhurry")
    const winWithLaunch = window as unknown as {
      launchQueue?: {
        setConsumer: (
          consumer: (launchParams: {
            files?: Array<{ getFile: () => Promise<File> }>;
          }) => void
        ) => void;
      };
    };
    winWithLaunch.launchQueue?.setConsumer((launchParams) => {
      const handles = launchParams.files;
      if (!handles || handles.length === 0) return;
      void (async () => {
        const files: File[] = [];
        for (const handle of handles) {
          try {
            files.push(await handle.getFile());
          } catch {
            // Skip unreadable handle safely
          }
        }
        if (files.length > 0) {
          void openFiles(files);
        }
      })();
    });

    // 2. Android / Mobile Web Share Target stashed files (?incoming=share)
    const params = new URLSearchParams(window.location.search);
    if (params.get("incoming") === "share" && "indexedDB" in window) {
      const req = indexedDB.open("webhurry-share-queue", 1);
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("incoming_files")) {
          db.close();
          return;
        }
        const tx = db.transaction("incoming_files", "readwrite");
        const store = tx.objectStore("incoming_files");
        const getAllReq = store.getAll();
        getAllReq.onsuccess = () => {
          const items = (getAllReq.result || []).filter(
            (entry): entry is File => entry instanceof File && entry.size > 0
          );
          store.clear();
          if (items.length > 0) {
            void openFiles(items);
          }
        };
        tx.oncomplete = () => db.close();
      };
      window.history.replaceState({}, "", "/file-opener");
    }

    // 3. Native Android APK Bridge (WhatsApp / File Manager single-tap ACTION_VIEW & ACTION_SEND)
    const consumeAndroidBridgeFiles = () => {
      const bridge = (
        window as unknown as {
          WebhurryAndroid?: {
            consumePendingFiles?: () => string;
          };
        }
      ).WebhurryAndroid;
      if (!bridge?.consumePendingFiles) return;
      try {
        const rawJson = bridge.consumePendingFiles();
        if (!rawJson) return;
        const parsed = JSON.parse(rawJson) as Array<{
          name?: string;
          mimeType?: string;
          base64?: string;
        }>;
        if (!Array.isArray(parsed) || parsed.length === 0) return;
        const incoming: File[] = [];
        for (const item of parsed) {
          if (!item.base64) continue;
          const binary = atob(item.base64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          incoming.push(
            new File([bytes], item.name || "shared-file", {
              type: item.mimeType || "application/octet-stream",
            })
          );
        }
        if (incoming.length > 0) {
          void openFiles(incoming);
        }
      } catch {
        // Ignore invalid bridge payloads gracefully
      }
    };

    consumeAndroidBridgeFiles();
    const onAndroidFiles = () => consumeAndroidBridgeFiles();
    window.addEventListener("webhurry:incoming-files", onAndroidFiles);
    if (params.get("incoming") === "android") {
      window.history.replaceState({}, "", "/file-opener");
    }
    return () => {
      window.removeEventListener("webhurry:incoming-files", onAndroidFiles);
    };
  }, [openFiles]);

  const handleOpenZipEntry = async (entryPath: string) => {
    if (!activeTab) return;
    setBusy(true);
    setError(null);
    try {
      const innerFile = await extractZipEntryAsFile(activeTab.file, entryPath);
      await openFiles([innerFile]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open file from ZIP archive.");
    } finally {
      setBusy(false);
    }
  };

  const resetAll = () => {
    setTabs([]);
    setActiveTabId(null);
    setError(null);
    setPdfPageImgUrl(null);
  };

  useEffect(() => {
    if (tabs.length === 0) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [tabs.length]);

  if (tabs.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-4 py-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs text-[var(--color-navy)]">
            <Smartphone className="h-4 w-4 shrink-0 text-[var(--color-royal-blue)] mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>
              <strong>Open Directly From WhatsApp (Android):</strong>{" "}
              {isNativeAndroidApp
                ? "Running inside the native Webhurry app! Tap any .docx, .xlsx, .pptx, or .pdf in WhatsApp → Open with Webhurry."
                : "Install our 197 KB Android APK for single-tap opening of .docx, .xlsx, .pptx & .pdf straight from WhatsApp."}
            </span>
          </div>
          {!isNativeAndroidApp && (
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/downloads/webhurry-android.apk"
                download="Webhurry.apk"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-[8px] wh-cta-gradient px-3 py-1.5 text-xs font-bold text-white whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download APK (197 KB)</span>
              </a>
              <Button variant="secondary" size="sm" onClick={openInstallPopup}>
                <span>Install Guide</span>
              </Button>
            </div>
          )}
        </div>

        <UploadDropzone
          acceptedExtensions={tool.acceptedExtensions}
          acceptedMimeTypes={tool.acceptedMimeTypes}
          maxRecommendedMb={tool.maxRecommendedMb}
          multiple={true}
          label="Open any file right here (No app needed)"
          helperText="Drop PDF, Word (.docx), Excel (.xlsx / .csv), PPT/PPTX, Images, Video, Audio, ZIP, JSON, Markdown, Code, or any binary file — or press Ctrl+V / Cmd+V."
          onFilesAccepted={(accepted) => void openFiles(accepted)}
        />
        {busy && <ProgressBar label="Inspecting & decoding file locally in browser..." />}
        {error && <ErrorState message={error} onRetry={() => setError(null)} retryLabel="Dismiss" />}
      </div>
    );
  }

  const p = activeTab?.preview;

  const viewerOverlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={p ? `Viewing ${p.filename}` : "Full-screen file viewer"}
      className="fixed inset-0 z-[9999] flex flex-col bg-[var(--color-surface)]"
      style={{
        paddingTop: "env(safe-area-inset-top, 0px)",
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
      }}
    >
      {/* Compact Single-Row Full-Screen App Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--color-border-soft)] bg-[var(--color-card-bg)] px-2.5 py-2 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            onClick={resetAll}
            aria-label="Close file viewer"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] text-[var(--color-navy)] hover:border-[var(--color-electric-blue)] cursor-pointer wh-transition"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          {p && (
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="shrink-0 text-[var(--color-royal-blue)]">
                  <TabIcon kind={p.kind} />
                </span>
                <h2 className="truncate text-sm font-extrabold text-[var(--color-navy)]">
                  {p.filename}
                </h2>
              </div>
              <p className="truncate text-[11px] text-[var(--color-text-muted)]">
                {p.detectedLabel} · {formatBytes(p.byteSize)}
              </p>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {p && (p.kind === "pdf" || p.kind === "image") && (
            <div className="hidden sm:flex items-center gap-1 mr-1">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoomPct((z) => Math.max(50, z - 25))}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] text-[var(--color-navy)] cursor-pointer"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="min-w-[42px] text-center text-xs font-bold text-[var(--color-navy)] tabular-nums">
                {zoomPct}%
              </span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoomPct((z) => Math.min(250, z + 25))}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] text-[var(--color-navy)] cursor-pointer"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>
          )}

          <label
            aria-label="Open another file"
            className="inline-flex h-9 items-center gap-1 rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-2.5 text-xs font-bold text-[var(--color-royal-blue)] hover:border-[var(--color-electric-blue)] cursor-pointer"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Open</span>
            <input
              type="file"
              multiple
              className="visually-hidden"
              onChange={(e) => e.target.files && void openFiles(Array.from(e.target.files))}
            />
          </label>

          {activeTab && (
            <button
              type="button"
              onClick={() => downloadBlob(activeTab.file, activeTab.file.name)}
              aria-label="Save copy"
              className="wh-cta-gradient inline-flex h-9 items-center gap-1 rounded-[8px] px-2.5 text-xs font-bold text-white cursor-pointer"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Save</span>
            </button>
          )}
        </div>
      </div>

      {/* Multi-file tab bar (only when 2+ files are open) */}
      {tabs.length > 1 && (
        <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-2.5 py-1.5 sm:px-4">
          {tabs.map((tab) => {
            const selected = tab.id === activeTab?.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => selectTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-[7px] border px-2.5 py-1 text-xs font-bold wh-transition cursor-pointer ${
                  selected
                    ? "border-[var(--color-royal-blue)] bg-[var(--color-royal-blue)] text-white"
                    : "border-[var(--color-border-soft)] bg-[var(--color-card-bg)] text-[var(--color-navy)]"
                }`}
              >
                <TabIcon kind={tab.preview.kind} />
                <span className="max-w-[140px] truncate">{tab.file.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {busy && (
        <div className="shrink-0 px-3 py-2 border-b border-[var(--color-border-soft)]">
          <ProgressBar label="Opening file locally..." />
        </div>
      )}
      {error && (
        <div className="shrink-0 px-3 py-2 border-b border-[var(--color-border-soft)]">
          <ErrorState message={error} onRetry={() => setError(null)} retryLabel="Dismiss" />
        </div>
      )}

      {/* Full-Height Document Viewport */}
      {p && activeTab && (
        <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
          {/* 1. PDF Previewer */}
          {p.kind === "pdf" && (
            <div className="flex flex-1 min-h-0 flex-col">
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-3 py-2 sm:px-4">
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pdfPageIndex <= 0 || pdfLoadingPage}
                    onClick={() => setPdfPageIndex((idx) => Math.max(0, idx - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Prev</span>
                  </Button>
                  <span className="text-xs font-bold text-[var(--color-navy)] tabular-nums">
                    Page {pdfPageIndex + 1} / {Math.max(1, pdfPageCount)}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pdfPageIndex >= pdfPageCount - 1 || pdfLoadingPage}
                    onClick={() => setPdfPageIndex((idx) => idx + 1)}
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>

                <div className="flex sm:hidden items-center gap-1">
                  <button
                    type="button"
                    aria-label="Zoom out"
                    onClick={() => setZoomPct((z) => Math.max(50, z - 25))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border border-[var(--color-border-soft)] bg-[var(--color-card-bg)] text-[var(--color-navy)]"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[38px] text-center text-[11px] font-bold text-[var(--color-navy)] tabular-nums">
                    {zoomPct}%
                  </span>
                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() => setZoomPct((z) => Math.min(250, z + 25))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border border-[var(--color-border-soft)] bg-[var(--color-card-bg)] text-[var(--color-navy)]"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex flex-1 min-h-0 justify-center overflow-auto bg-[var(--color-bg-light)] p-2 sm:p-5">
                {pdfPageImgUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={pdfPageImgUrl}
                    alt={`PDF Page ${pdfPageIndex + 1}`}
                    style={{ width: `${zoomPct}%`, maxWidth: "none" }}
                    className="self-start rounded shadow-sm bg-white"
                  />
                ) : (
                  <p className="py-12 text-xs text-[var(--color-text-muted)]">
                    Rendering PDF page {pdfPageIndex + 1}...
                  </p>
                )}
              </div>
            </div>
          )}

          {/* 2. Image Previewer */}
          {p.kind === "image" && mediaObjectUrl && (
            <div className="flex flex-1 min-h-0 items-center justify-center overflow-auto bg-[var(--color-bg-light)] p-3 sm:p-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mediaObjectUrl}
                alt={p.filename}
                style={{ width: zoomPct === 100 ? "auto" : `${zoomPct}%`, maxHeight: zoomPct === 100 ? "100%" : "none" }}
                className="rounded shadow-sm object-contain"
              />
            </div>
          )}

          {/* 3. Word (.docx / .doc) Previewer */}
          {p.kind === "docx" && (
            <div className="flex flex-1 min-h-0 flex-col">
              {p.model.warning && (
                <div className="shrink-0 border-b border-amber-500/40 bg-[var(--color-bg-light)] px-4 py-2 text-xs text-[var(--color-navy)]">
                  {p.model.warning}
                </div>
              )}
              <div className="flex-1 min-h-0 overflow-auto bg-[var(--color-bg-light)] p-3 sm:p-6">
                <div className="mx-auto max-w-3xl rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-card-bg)] p-4 sm:p-8 space-y-3 shadow-xs">
                  {p.model.blocks.length === 0 ? (
                    <p className="text-sm text-[var(--color-text-muted)]">
                      No readable paragraphs or tables were found in this document.
                    </p>
                  ) : (
                    p.model.blocks.map((block, bIdx) => {
                      if (block.kind === "page-break") {
                        return <hr key={bIdx} className="my-4 border-dashed border-[var(--color-border-soft)]" />;
                      }
                      if (block.kind === "heading") {
                        return (
                          <h3
                            key={bIdx}
                            className={`font-extrabold text-[var(--color-navy)] ${
                              block.level === 1 ? "text-xl pt-2" : block.level === 2 ? "text-lg pt-1" : "text-base"
                            }`}
                          >
                            {block.text}
                          </h3>
                        );
                      }
                      if (block.kind === "paragraph") {
                        return (
                          <p key={bIdx} className="text-sm leading-relaxed text-[var(--color-navy)]">
                            {block.isBullet ? `• ${block.text}` : block.text}
                          </p>
                        );
                      }
                      if (block.kind === "table") {
                        return (
                          <div key={bIdx} className="overflow-x-auto rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-card-bg)]">
                            <table className="min-w-full border-collapse text-xs">
                              <tbody>
                                {block.rows.map((row, rIdx) => (
                                  <tr
                                    key={rIdx}
                                    className={
                                      rIdx === 0
                                        ? "bg-[var(--color-bg-light)] font-bold text-[var(--color-navy)]"
                                        : "border-t border-[var(--color-border-soft)]"
                                    }
                                  >
                                    {row.map((cell, cIdx) => (
                                      <td key={cIdx} className="border-r last:border-r-0 border-[var(--color-border-soft)] px-2.5 py-1.5 text-[var(--color-navy)] whitespace-nowrap">
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        );
                      }
                      if (block.kind === "image" && p.model.images[block.imageIndex]) {
                        return <EmbeddedImagePreview key={bIdx} image={p.model.images[block.imageIndex]} />;
                      }
                      return null;
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4. Excel / CSV Spreadsheet Viewer — Full-screen, crisp Excel grid */}
          {p.kind === "spreadsheet" && (() => {
            const sheets = p.model.sheets;
            const activeSheet = sheets[activeSheetIdx] ?? sheets[0];
            const query = sheetSearch.trim().toLowerCase();
            const rawRows = activeSheet ? activeSheet.rows : [];
            const maxCols = rawRows.reduce((max, r) => Math.max(max, r.length), 0);
            const normalizedRows = rawRows
              .filter(
                (r, idx) =>
                  idx === 0 || !query || r.some((cell) => cell.toLowerCase().includes(query))
              )
              .slice(0, 500)
              .map((r) => {
                if (r.length >= maxCols) return r;
                const padded = r.slice();
                while (padded.length < maxCols) padded.push("");
                return padded;
              });

            const headerRow = normalizedRows[0] ?? [];
            const bodyRows = normalizedRows.slice(1);
            const colIndices = Array.from({ length: maxCols }, (_, i) => i);

            return (
              <div className="flex flex-1 min-h-0 flex-col">
                {p.model.warning && (
                  <div className="shrink-0 border-b border-amber-500/40 bg-[var(--color-bg-light)] px-3 py-1.5 text-xs text-[var(--color-navy)]">
                    {p.model.warning}
                  </div>
                )}

                {/* Slim Search & Export Strip */}
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-2.5 py-1.5 sm:px-4">
                  <div className="relative flex-1 max-w-xs">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--color-text-muted)]" aria-hidden="true" />
                    <input
                      type="search"
                      value={sheetSearch}
                      onChange={(e) => setSheetSearch(e.target.value)}
                      placeholder="Find in sheet..."
                      aria-label="Filter spreadsheet rows"
                      className="h-8 w-full rounded-[7px] border border-[var(--color-border-soft)] bg-[var(--color-card-bg)] pl-8 pr-2.5 text-xs text-[var(--color-navy)]"
                    />
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="hidden sm:inline text-[11px] font-semibold text-[var(--color-text-muted)] tabular-nums">
                      {rawRows.length} rows × {maxCols} cols
                    </span>
                    {activeSheet && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          const csv = activeSheet.rows
                            .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
                            .join("\n");
                          downloadBlob(
                            new Blob([csv], { type: "text/csv;charset=utf-8" }),
                            `${activeSheet.name || "sheet"}.csv`
                          );
                        }}
                      >
                        CSV
                      </Button>
                    )}
                  </div>
                </div>

                {/* Full-Screen Scrollable Excel Grid */}
                {activeSheet && maxCols > 0 ? (
                  <div className="flex-1 min-h-0 overflow-auto bg-[var(--color-card-bg)]">
                    <table className="w-max min-w-full border-separate border-spacing-0 text-xs">
                      <thead className="sticky top-0 z-20 bg-[var(--color-surface)]">
                        {/* Excel Column Letters Row (A, B, C...) */}
                        <tr>
                          <th
                            aria-label="Row number"
                            className="sticky left-0 z-30 h-7 w-10 min-w-[40px] border-b border-r border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-1 text-center text-[10px] font-bold text-[var(--color-text-muted)]"
                          >
                            #
                          </th>
                          {colIndices.map((cIdx) => (
                            <th
                              key={cIdx}
                              className="h-7 min-w-[96px] max-w-[260px] border-b border-r border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-2.5 text-center text-[10px] font-bold tracking-wide text-[var(--color-text-muted)]"
                            >
                              {columnIndexToLetter(cIdx)}
                            </th>
                          ))}
                        </tr>
                        {/* First Data Row pinned as Header */}
                        {headerRow.length > 0 && (
                          <tr>
                            <th className="sticky left-0 z-30 border-b border-r border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-1.5 py-2 text-center font-mono text-[11px] font-semibold text-[var(--color-text-muted)]">
                              1
                            </th>
                            {headerRow.map((cell, cIdx) => (
                              <th
                                key={cIdx}
                                title={cell}
                                className="min-w-[96px] max-w-[260px] border-b border-r border-[var(--color-border-soft)] bg-[var(--color-surface)] px-2.5 py-2 text-left text-xs font-extrabold text-[var(--color-navy)] whitespace-nowrap overflow-hidden text-ellipsis shadow-[0_1px_0_var(--color-border-soft)]"
                              >
                                {cell || "\u00A0"}
                              </th>
                            ))}
                          </tr>
                        )}
                      </thead>
                      <tbody>
                        {bodyRows.map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className={
                              rIdx % 2 === 1
                                ? "bg-[var(--color-bg-light)]/50"
                                : "bg-[var(--color-card-bg)]"
                            }
                          >
                            <td className="sticky left-0 z-10 border-b border-r border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-1.5 py-1.5 text-center font-mono text-[11px] text-[var(--color-text-muted)] tabular-nums">
                              {rIdx + 2}
                            </td>
                            {row.map((cell, cIdx) => {
                              const numeric = isNumericCell(cell);
                              return (
                                <td
                                  key={cIdx}
                                  title={cell}
                                  className={`min-w-[96px] max-w-[260px] border-b border-r border-[var(--color-border-soft)] px-2.5 py-1.5 text-[var(--color-navy)] whitespace-nowrap overflow-hidden text-ellipsis ${
                                    numeric ? "text-right tabular-nums" : "text-left"
                                  }`}
                                >
                                  {cell || "\u00A0"}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex flex-1 items-center justify-center p-6 text-xs text-[var(--color-text-muted)]">
                    No rows found in workbook.
                  </div>
                )}

                {/* Bottom Sheet Tabs Bar (Excel / Google Sheets style) */}
                {sheets.length > 0 && (
                  <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-t border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-2.5 py-2 sm:px-4">
                    {sheets.map((s, idx) => {
                      const active = idx === activeSheetIdx;
                      return (
                        <button
                          key={`${s.name}-${idx}`}
                          type="button"
                          onClick={() => setActiveSheetIdx(idx)}
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-[7px] border px-3 py-1.5 text-xs font-bold cursor-pointer wh-transition ${
                            active
                              ? "border-[var(--color-royal-blue)] bg-[var(--color-card-bg)] text-[var(--color-royal-blue)] shadow-xs"
                              : "border-transparent bg-transparent text-[var(--color-text-muted)] hover:bg-[var(--color-card-bg)]/60"
                          }`}
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{s.name}</span>
                          <span className="text-[10px] opacity-75 tabular-nums">({s.rows.length})</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 5. PowerPoint (.pptx / .ppt) Slide Deck Viewer */}
          {p.kind === "pptx" && (() => {
            const slides = p.model.slides;
            const slide = slides[activeSlideIdx] ?? slides[0];
            return (
              <div className="flex flex-1 min-h-0 flex-col">
                {p.model.warning && (
                  <div className="shrink-0 border-b border-amber-500/40 bg-[var(--color-bg-light)] px-4 py-2 text-xs text-[var(--color-navy)]">
                    {p.model.warning}
                  </div>
                )}

                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-3 py-2 sm:px-4">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={activeSlideIdx <= 0}
                    onClick={() => setActiveSlideIdx((i) => Math.max(0, i - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Prev</span>
                  </Button>
                  <span className="text-xs font-bold text-[var(--color-navy)] tabular-nums">
                    Slide {activeSlideIdx + 1} / {slides.length}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={activeSlideIdx >= slides.length - 1}
                    onClick={() => setActiveSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>

                <div className="flex-1 min-h-0 overflow-auto bg-[var(--color-bg-light)] p-3 sm:p-6">
                  {slide && (
                    <div className="mx-auto max-w-3xl rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-card-bg)] p-5 sm:p-8 space-y-4 shadow-xs">
                      <h3 className="text-xl font-extrabold text-[var(--color-navy)] border-b border-[var(--color-border-soft)] pb-2">
                        {slide.title}
                      </h3>
                      {slide.bullets.length > 0 && (
                        <ul className="space-y-2 text-sm text-[var(--color-navy)] list-disc pl-5">
                          {slide.bullets.map((b, idx) => (
                            <li key={idx}>{b}</li>
                          ))}
                        </ul>
                      )}
                      {slide.images.length > 0 && (
                        <div className="flex flex-wrap gap-3">
                          {slide.images.map((img, i) => (
                            <EmbeddedImagePreview key={i} image={img} />
                          ))}
                        </div>
                      )}
                      {slide.tables.map((tbl, tIdx) => (
                        <div key={tIdx} className="overflow-x-auto rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-card-bg)]">
                          <table className="min-w-full border-collapse text-xs">
                            <tbody>
                              {tbl.map((row, rIdx) => (
                                <tr key={rIdx} className="border-t first:border-t-0 border-[var(--color-border-soft)]">
                                  {row.map((cell, cIdx) => (
                                    <td key={cIdx} className="px-2.5 py-1.5 text-[var(--color-navy)] whitespace-nowrap">
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ))}
                      {slide.notes && (
                        <div className="rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-3 text-xs text-[var(--color-text-muted)]">
                          <strong className="text-[var(--color-navy)]">Speaker Notes:</strong> {slide.notes}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* 6. Audio / Video Media Player */}
          {p.kind === "audio" && mediaObjectUrl && (
            <div className="flex flex-1 min-h-0 items-center justify-center bg-[var(--color-bg-light)] p-6">
              <audio controls src={mediaObjectUrl} className="w-full max-w-xl" />
            </div>
          )}

          {p.kind === "video" && mediaObjectUrl && (
            <div className="flex flex-1 min-h-0 items-center justify-center bg-black">
              <video controls src={mediaObjectUrl} className="max-h-full max-w-full" />
            </div>
          )}

          {/* 7. ZIP Archive Explorer */}
          {p.kind === "zip" && (
            <div className="flex-1 min-h-0 overflow-auto bg-[var(--color-card-bg)]">
              <table className="min-w-full border-collapse text-xs">
                <thead>
                  <tr className="sticky top-0 bg-[var(--color-bg-light)] text-left text-[var(--color-navy)] border-b border-[var(--color-border-soft)]">
                    <th className="px-3 py-2 font-bold">Archive Path</th>
                    <th className="px-3 py-2 font-bold">Size</th>
                    <th className="px-3 py-2 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {p.entries
                    .filter((e) => !e.isDir)
                    .map((entry) => (
                      <tr key={entry.path} className="border-b border-[var(--color-border-soft)]">
                        <td className="px-3 py-2 font-mono text-[var(--color-navy)] break-all">
                          {entry.path}
                        </td>
                        <td className="px-3 py-2 text-[var(--color-text-muted)] whitespace-nowrap">
                          {entry.uncompressedSize > 0 ? formatBytes(entry.uncompressedSize) : "—"}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void handleOpenZipEntry(entry.path)}
                          >
                            Preview
                          </Button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 8. Text / JSON / Code / HTML / Markdown Viewer */}
          {p.kind === "text" && (
            <div className="flex flex-1 min-h-0 flex-col">
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-3 py-2 sm:px-4">
                <span className="text-xs text-[var(--color-text-muted)]">
                  {p.lineCount.toLocaleString()} lines · {p.charCount.toLocaleString()} chars
                  {p.truncated ? " (first 250k)" : ""}
                </span>
                <div className="flex items-center gap-2">
                  {(p.textFormat === "html" || (p.textFormat === "json" && p.prettyJson)) && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setPrettyView((v) => !v)}
                    >
                      {prettyView ? "Raw" : "Formatted"}
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      await navigator.clipboard.writeText(p.prettyJson && prettyView ? p.prettyJson : p.text);
                      setCopiedText(true);
                      setTimeout(() => setCopiedText(false), 1800);
                    }}
                  >
                    {copiedText ? <Check className="h-3.5 w-3.5 text-[var(--color-success)]" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedText ? "Copied" : "Copy"}</span>
                  </Button>
                </div>
              </div>

              {p.textFormat === "html" && prettyView ? (
                <iframe
                  sandbox=""
                  srcDoc={p.text}
                  title={`Sandboxed HTML preview of ${p.filename}`}
                  className="flex-1 min-h-0 w-full bg-white"
                />
              ) : (
                <pre className="flex-1 min-h-0 overflow-auto bg-[var(--color-bg-light)] p-3 sm:p-5 font-mono text-xs leading-relaxed text-[var(--color-navy)] whitespace-pre-wrap break-words">
                  {p.textFormat === "json" && p.prettyJson && prettyView ? p.prettyJson : p.text}
                </pre>
              )}
            </div>
          )}

          {/* 9. Unknown Binary Inspector */}
          {p.kind === "binary" && (
            <div className="flex flex-1 min-h-0 flex-col">
              <p className="shrink-0 border-b border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-3 py-2 text-xs text-[var(--color-text-muted)]">
                Binary / proprietary file format — raw hex &amp; ASCII byte inspector (first 2 KB):
              </p>
              <pre className="flex-1 min-h-0 overflow-auto bg-[var(--color-bg-light)] p-3 sm:p-5 font-mono text-xs text-[var(--color-navy)]">
                {p.hexPreview}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return typeof document !== "undefined" ? createPortal(viewerOverlay, document.body) : viewerOverlay;
}
