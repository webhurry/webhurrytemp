"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Download,
  FileArchive,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Music,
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

  return (
    <div className="space-y-4">
      {/* Top Bar: Open File Tabs + Add More + Clear */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((tab) => {
            const selected = tab.id === activeTab?.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => selectTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-xs font-bold wh-transition cursor-pointer ${
                  selected
                    ? "border-[var(--color-royal-blue)] bg-[var(--color-royal-blue)] text-white"
                    : "border-[var(--color-border-soft)] bg-[var(--color-card-bg)] text-[var(--color-navy)] hover:border-[var(--color-electric-blue)]"
                }`}
              >
                <TabIcon kind={tab.preview.kind} />
                <span className="max-w-[160px] truncate">{tab.file.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="min-h-9 inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-card-bg)] px-3 py-1.5 text-xs font-bold text-[var(--color-royal-blue)] hover:bg-[var(--color-bg-light)] cursor-pointer">
            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open another file</span>
            <input
              type="file"
              multiple
              className="visually-hidden"
              onChange={(e) => e.target.files && void openFiles(Array.from(e.target.files))}
            />
          </label>
          {activeTab && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => downloadBlob(activeTab.file, activeTab.file.name)}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save copy</span>
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={resetAll}>
            Close all
          </Button>
        </div>
      </div>

      {busy && <ProgressBar label="Opening file locally..." />}
      {error && <ErrorState message={error} onRetry={() => setError(null)} retryLabel="Dismiss" />}

      {p && activeTab && (
        <div className="rounded-[14px] border border-[var(--color-border-soft)] bg-[var(--color-card-bg)] p-4 sm:p-5 space-y-4 shadow-xs">
          {/* File Metadata Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-soft)] pb-3">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-[var(--color-navy)] break-all">
                  {p.filename}
                </h2>
                <span className="rounded-full bg-[var(--color-bg-light)] border border-[var(--color-border-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-royal-blue)]">
                  {p.detectedLabel}
                </span>
              </div>
              <p className="text-xs text-[var(--color-text-muted)] font-mono">
                Size: {formatBytes(p.byteSize)} · SHA-256: {p.sha256.slice(0, 16)}…
              </p>
            </div>

            {(p.kind === "pdf" || p.kind === "image") && (
              <div className="flex items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label="Zoom out"
                  onClick={() => setZoomPct((z) => Math.max(50, z - 25))}
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <span className="min-w-[46px] text-center text-xs font-bold text-[var(--color-navy)]">
                  {zoomPct}%
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label="Zoom in"
                  onClick={() => setZoomPct((z) => Math.min(250, z + 25))}
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {/* 1. PDF Previewer */}
          {p.kind === "pdf" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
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
                  <span className="text-xs font-bold text-[var(--color-navy)]">
                    Page {pdfPageIndex + 1} of {Math.max(1, pdfPageCount)}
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
              </div>
              <div className="flex justify-center overflow-auto rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4 max-h-[680px]">
                {pdfPageImgUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={pdfPageImgUrl}
                    alt={`PDF Page ${pdfPageIndex + 1}`}
                    style={{ width: `${zoomPct}%`, maxWidth: "none" }}
                    className="rounded shadow-sm bg-white"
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
            <div className="flex justify-center overflow-auto rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4 max-h-[650px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mediaObjectUrl}
                alt={p.filename}
                style={{ width: zoomPct === 100 ? "auto" : `${zoomPct}%` }}
                className="max-h-[580px] rounded shadow-sm object-contain"
              />
            </div>
          )}

          {/* 3. Word (.docx / .doc) Previewer */}
          {p.kind === "docx" && (
            <div className="space-y-4">
              {p.model.warning && (
                <div className="rounded-[8px] border border-amber-500/40 bg-[var(--color-bg-light)] p-3 text-xs text-[var(--color-navy)]">
                  {p.model.warning}
                </div>
              )}
              <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-5 sm:p-7 space-y-3 max-h-[640px] overflow-auto">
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
                        <div key={bIdx} className="overflow-auto rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-card-bg)]">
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
                                    <td key={cIdx} className="border-r last:border-r-0 border-[var(--color-border-soft)] px-2.5 py-1.5 text-[var(--color-navy)]">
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
          )}

          {/* 4. Excel / CSV Spreadsheet Viewer */}
          {p.kind === "spreadsheet" && (() => {
            const sheets = p.model.sheets;
            const activeSheet = sheets[activeSheetIdx] ?? sheets[0];
            const query = sheetSearch.trim().toLowerCase();
            const filteredRows = activeSheet
              ? activeSheet.rows.filter(
                  (r, idx) =>
                    idx === 0 || !query || r.some((cell) => cell.toLowerCase().includes(query))
                )
              : [];

            return (
              <div className="space-y-3">
                {p.model.warning && (
                  <div className="rounded-[8px] border border-amber-500/40 bg-[var(--color-bg-light)] p-3 text-xs text-[var(--color-navy)]">
                    {p.model.warning}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {sheets.map((s, idx) => (
                      <Button
                        key={`${s.name}-${idx}`}
                        variant={idx === activeSheetIdx ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => setActiveSheetIdx(idx)}
                      >
                        {s.name} ({s.rows.length})
                      </Button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--color-text-muted)]" aria-hidden="true" />
                      <input
                        type="search"
                        value={sheetSearch}
                        onChange={(e) => setSheetSearch(e.target.value)}
                        placeholder="Filter rows..."
                        aria-label="Filter spreadsheet rows"
                        className="min-h-9 rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] pl-8 pr-2.5 text-xs text-[var(--color-navy)]"
                      />
                    </div>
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
                        Export CSV
                      </Button>
                    )}
                  </div>
                </div>

                {activeSheet ? (
                  <div className="max-h-[560px] overflow-auto rounded-[10px] border border-[var(--color-border-soft)]">
                    <table className="min-w-full border-collapse text-xs">
                      <tbody>
                        {filteredRows.slice(0, 300).map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className={
                              rIdx === 0
                                ? "sticky top-0 bg-[var(--color-bg-light)] font-bold text-[var(--color-navy)]"
                                : "border-t border-[var(--color-border-soft)]"
                            }
                          >
                            <td className="border-r border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-2 py-1.5 text-[var(--color-text-muted)] font-mono">
                              {rIdx + 1}
                            </td>
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className="border-r last:border-r-0 border-[var(--color-border-soft)] px-2.5 py-1.5 text-[var(--color-navy)] whitespace-nowrap"
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--color-text-muted)]">No rows found in workbook.</p>
                )}
              </div>
            );
          })()}

          {/* 5. PowerPoint (.pptx / .ppt) Slide Deck Viewer */}
          {p.kind === "pptx" && (() => {
            const slides = p.model.slides;
            const slide = slides[activeSlideIdx] ?? slides[0];
            return (
              <div className="space-y-3">
                {p.model.warning && (
                  <div className="rounded-[8px] border border-amber-500/40 bg-[var(--color-bg-light)] p-3 text-xs text-[var(--color-navy)]">
                    {p.model.warning}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={activeSlideIdx <= 0}
                      onClick={() => setActiveSlideIdx((i) => Math.max(0, i - 1))}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>Prev Slide</span>
                    </Button>
                    <span className="text-xs font-bold text-[var(--color-navy)]">
                      Slide {activeSlideIdx + 1} of {slides.length}
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={activeSlideIdx >= slides.length - 1}
                      onClick={() => setActiveSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
                    >
                      <span>Next Slide</span>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {slide && (
                  <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-6 space-y-4">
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
                      <div key={tIdx} className="overflow-auto rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-card-bg)]">
                        <table className="min-w-full border-collapse text-xs">
                          <tbody>
                            {tbl.map((row, rIdx) => (
                              <tr key={rIdx} className="border-t first:border-t-0 border-[var(--color-border-soft)]">
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className="px-2.5 py-1.5 text-[var(--color-navy)]">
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
                      <div className="rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-card-bg)] p-3 text-xs text-[var(--color-text-muted)]">
                        <strong className="text-[var(--color-navy)]">Speaker Notes:</strong> {slide.notes}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 6. Audio / Video Media Player */}
          {p.kind === "audio" && mediaObjectUrl && (
            <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-6">
              <audio controls src={mediaObjectUrl} className="w-full" />
            </div>
          )}

          {p.kind === "video" && mediaObjectUrl && (
            <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-black overflow-hidden">
              <video controls src={mediaObjectUrl} className="max-h-[560px] w-full" />
            </div>
          )}

          {/* 7. ZIP Archive Explorer */}
          {p.kind === "zip" && (
            <div className="space-y-2 max-h-[540px] overflow-auto rounded-[10px] border border-[var(--color-border-soft)]">
              <table className="min-w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--color-bg-light)] text-left text-[var(--color-navy)]">
                    <th className="px-3 py-2 font-bold">Archive Path</th>
                    <th className="px-3 py-2 font-bold">Size</th>
                    <th className="px-3 py-2 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {p.entries
                    .filter((e) => !e.isDir)
                    .map((entry) => (
                      <tr key={entry.path} className="border-t border-[var(--color-border-soft)]">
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
                            Preview File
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
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[var(--color-text-muted)]">
                  {p.lineCount.toLocaleString()} lines · {p.charCount.toLocaleString()} characters
                  {p.truncated ? " (showing first 250,000 chars)" : ""}
                </span>
                <div className="flex items-center gap-2">
                  {(p.textFormat === "html" || (p.textFormat === "json" && p.prettyJson)) && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setPrettyView((v) => !v)}
                    >
                      {prettyView ? "Show Raw Source" : "Show Formatted View"}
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
                    <span>{copiedText ? "Copied" : "Copy text"}</span>
                  </Button>
                </div>
              </div>

              {p.textFormat === "html" && prettyView ? (
                <iframe
                  sandbox=""
                  srcDoc={p.text}
                  title={`Sandboxed HTML preview of ${p.filename}`}
                  className="h-[460px] w-full rounded-[10px] border border-[var(--color-border-soft)] bg-white"
                />
              ) : (
                <pre className="max-h-[540px] overflow-auto rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4 font-mono text-xs leading-relaxed text-[var(--color-navy)] whitespace-pre-wrap break-words">
                  {p.textFormat === "json" && p.prettyJson && prettyView ? p.prettyJson : p.text}
                </pre>
              )}
            </div>
          )}

          {/* 9. Unknown Binary Inspector */}
          {p.kind === "binary" && (
            <div className="space-y-2">
              <p className="text-xs text-[var(--color-text-muted)]">
                Binary / proprietary file format — displaying raw hex &amp; ASCII byte inspector (first 2 KB):
              </p>
              <pre className="max-h-[460px] overflow-auto rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-4 font-mono text-xs text-[var(--color-navy)]">
                {p.hexPreview}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
