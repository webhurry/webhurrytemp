"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Link2,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import type { ToolDefinition } from "@/lib/tool-types";
import {
  rankDriveEntries,
  type DriveEntry,
  type RankedDriveEntry,
} from "@/lib/drive-search";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

type EntryTypeFilter = "all" | "files" | "folders";

const MATCH_BADGE_STYLES: Record<RankedDriveEntry["matchLabel"], string> = {
  "Exact Match": "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]",
  "Close Match": "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]",
  "Fuzzy Match": "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]",
  Listed: "border-[var(--color-border-soft)] bg-[var(--color-bg-light)] text-[var(--color-text-muted)]",
};

function getKindBadge(kind: DriveEntry["kind"]): string {
  if (kind === "folder") return "Folder";
  if (kind === "doc") return "Google Doc (PDF)";
  if (kind === "sheet") return "Google Sheet (XLSX)";
  if (kind === "slide") return "Google Slides (PDF)";
  return "File";
}

export function DriveSearchWorkspace({ tool }: { tool: ToolDefinition }) {
  const [driveUrl, setDriveUrl] = useState("");
  const [includeSubfolders, setIncludeSubfolders] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [loadedFolderId, setLoadedFolderId] = useState<string | null>(null);
  const [entries, setEntries] = useState<DriveEntry[]>([]);
  const [scannedSubfolders, setScannedSubfolders] = useState(0);

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<EntryTypeFilter>("all");

  const searchInputRef = useRef<HTMLInputElement>(null);

  const loadDriveLink = async (urlToLoad: string) => {
    const clean = urlToLoad.trim();
    if (!clean) {
      setErrorMessage("Please paste a public Google Drive folder or file link first.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/drive-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: clean,
          includeSubfolders,
        }),
      });

      const payload = (await res.json()) as {
        error?: string;
        folderId?: string;
        entries?: DriveEntry[];
        scannedSubfolders?: number;
      };

      if (!res.ok) {
        setErrorMessage(
          payload.error || "Unable to load that Google Drive link. Check that sharing is public."
        );
        return;
      }

      const loaded = Array.isArray(payload.entries) ? payload.entries : [];
      setEntries(loaded);
      setLoadedFolderId(payload.folderId ?? null);
      setScannedSubfolders(payload.scannedSubfolders ?? 0);
      setTypeFilter("all");
      setDriveUrl(clean);

      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 60);
    } catch {
      setErrorMessage("Network error while reaching Google Drive. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadDriveLink(driveUrl);
  };

  const handleReset = () => {
    setDriveUrl("");
    setEntries([]);
    setLoadedFolderId(null);
    setScannedSubfolders(0);
    setSearchQuery("");
    setTypeFilter("all");
    setErrorMessage(null);
  };

  const fileCount = useMemo(
    () => entries.filter((item) => item.kind !== "folder").length,
    [entries]
  );
  const folderCount = useMemo(
    () => entries.filter((item) => item.kind === "folder").length,
    [entries]
  );

  const filteredEntries = useMemo(() => {
    const subset = entries.filter((item) => {
      if (typeFilter === "files") return item.kind !== "folder";
      if (typeFilter === "folders") return item.kind === "folder";
      return true;
    });
    return rankDriveEntries(subset, searchQuery);
  }, [entries, typeFilter, searchQuery]);

  return (
    <div className="space-y-6" data-tool-slug={tool.slug}>
      {/* Step 1: Paste Public Drive Link */}
      <form onSubmit={handleLoadSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="drive-url-input"
            className="block text-sm font-bold text-[var(--color-navy)]"
          >
            1. Paste Public Google Drive Link
          </label>
          <p className="text-xs text-[var(--color-text-muted)]">
            Paste any &ldquo;Anyone with the link&rdquo; folder or file URL (`drive.google.com/drive/folders/...`).
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Link2
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            <input
              id="drive-url-input"
              type="text"
              inputMode="url"
              value={driveUrl}
              onChange={(e) => setDriveUrl(e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              aria-describedby="drive-link-help"
              className="h-11 w-full rounded-[10px] border border-[var(--color-border-soft)] bg-white pl-10 pr-3 text-sm text-[var(--color-navy)] placeholder:text-[var(--color-text-muted)]/75 focus:border-[var(--color-electric-blue)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={isLoading}
              isLoading={isLoading}
              loadingLabel="Loading files..."
              className="flex-1 sm:flex-none whitespace-nowrap"
            >
              Load Drive Files
            </Button>

            {loadedFolderId && (
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={handleReset}
                aria-label="Clear loaded Drive link"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Clear</span>
              </Button>
            )}
          </div>
        </div>

        <div
          id="drive-link-help"
          className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-muted)]"
        >
          <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-[var(--color-navy)]">
            <input
              type="checkbox"
              checked={includeSubfolders}
              onChange={(e) => setIncludeSubfolders(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--color-border-soft)] accent-[var(--color-electric-blue)]"
            />
            <span>Also scan inside public subfolders (up to 8 subfolders)</span>
          </label>
          <span>Supports PDFs, images, Docs, Sheets &amp; shared folders</span>
        </div>
      </form>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs sm:text-sm text-[#B91C1C]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Step 2: Search Name / Roll No & Closest Match Results */}
      {loadedFolderId && !isLoading && (
        <div className="space-y-4 border-t border-[var(--color-border-soft)] pt-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <label
                htmlFor="drive-entry-search"
                className="flex items-center gap-1.5 text-sm font-bold text-[var(--color-navy)]"
              >
                <Search className="h-4 w-4 text-[var(--color-royal-blue)]" aria-hidden="true" />
                <span>2. Search Your Name, Roll Number, or Filename</span>
              </label>
              <p className="text-xs text-[var(--color-text-muted)]">
                Loaded <strong>{entries.length}</strong> item{entries.length === 1 ? "" : "s"}
                {scannedSubfolders > 0
                  ? ` (including ${scannedSubfolders} subfolder${scannedSubfolders === 1 ? "" : "s"})`
                  : ""}
                . Closest matches appear at the top.
              </p>
            </div>

            {entries.length > 0 && (
              <div
                role="group"
                aria-label="Filter loaded Drive items"
                className="flex flex-wrap items-center gap-1.5"
              >
                {(
                  [
                    { id: "all", label: `All (${entries.length})` },
                    { id: "files", label: `Files (${fileCount})` },
                    { id: "folders", label: `Folders (${folderCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={typeFilter === tab.id}
                    onClick={() => setTypeFilter(tab.id)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-bold cursor-pointer wh-transition",
                      typeFilter === tab.id
                        ? "border-[var(--color-navy)] bg-[var(--color-navy)] text-white"
                        : "border-[var(--color-border-soft)] bg-white text-[var(--color-navy)] hover:border-[var(--color-electric-blue)]"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              id="drive-entry-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type your name, roll number, certificate ID, or keyword..."
              className="h-11 w-full rounded-[10px] border border-[var(--color-electric-blue)]/45 bg-[var(--color-bg-light)]/50 pl-10 pr-4 text-sm text-[var(--color-navy)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-royal-blue)] focus:bg-white focus:outline-none"
            />
          </div>

          {entries.length === 0 ? (
            <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)]/50 p-6 text-center text-sm text-[var(--color-text-muted)]">
              This public folder appears empty or has no visible file entries. Verify that files inside are shared publicly with the folder.
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)]/50 p-6 text-center space-y-2">
              <p className="text-sm font-semibold text-[var(--color-navy)]">
                No close matches found for &ldquo;{searchQuery}&rdquo;
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                Try fewer letters, just your first name, roll number, or switch the filter to All ({entries.length}).
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {searchQuery.trim() && (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-royal-blue)]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Showing {filteredEntries.length} closest match
                    {filteredEntries.length === 1 ? "" : "es"} for &ldquo;{searchQuery.trim()}&rdquo;
                  </span>
                </div>
              )}

              <ul className="divide-y divide-[var(--color-border-soft)] overflow-hidden rounded-[12px] border border-[var(--color-border-soft)] bg-white">
                {filteredEntries.map((item) => (
                  <li
                    key={`${item.id}-${item.folderPath ?? "root"}`}
                    className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-[var(--color-bg-light)]/45 wh-transition"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]">
                        {item.kind === "folder" ? (
                          <FolderOpen className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <FileText className="h-5 w-5" aria-hidden="true" />
                        )}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="break-words text-sm font-bold text-[var(--color-navy)]">
                            {item.title}
                          </span>
                          {searchQuery.trim() && (
                            <span
                              className={cn(
                                "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold",
                                MATCH_BADGE_STYLES[item.matchLabel]
                              )}
                            >
                              {item.matchLabel}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--color-text-muted)]">
                          <span>{getKindBadge(item.kind)}</span>
                          {item.folderPath && (
                            <span>· Inside folder: {item.folderPath}</span>
                          )}
                          {item.lastModified && <span>· {item.lastModified}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {item.kind === "folder" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void loadDriveLink(item.viewUrl)}
                            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--color-royal-blue)] bg-[var(--color-royal-blue)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#062EC4] cursor-pointer wh-transition"
                          >
                            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Open Folder</span>
                          </button>
                          <a
                            href={item.viewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--color-border-soft)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--color-navy)] hover:border-[var(--color-electric-blue)] wh-transition"
                          >
                            <span>Drive</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </>
                      ) : (
                        <>
                          <a
                            href={item.downloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            download
                            className="inline-flex items-center gap-1.5 rounded-[8px] wh-cta-gradient px-3.5 py-1.5 text-xs font-bold text-white shadow-xs wh-transition"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Download</span>
                          </a>
                          <a
                            href={item.viewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--color-border-soft)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--color-navy)] hover:border-[var(--color-electric-blue)] wh-transition"
                          >
                            <span>View</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!loadedFolderId && !isLoading && (
        <div className="flex items-center gap-2 rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)]/50 px-3.5 py-2.5 text-xs text-[var(--color-text-muted)]">
          <span>
            Works best with public folders shared for exam results, admit cards, certificates, event photos, or shared notes. Your search query runs privately right in your browser.
          </span>
        </div>
      )}
    </div>
  );
}
