"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  GripVertical,
  LayoutGrid,
  List,
  Loader2,
  RotateCw,
  Trash2,
  X,
} from "lucide-react";
import { formatBytes, cn } from "@/lib/utils";
import { getPdfInfoAndThumbnails, renderPdfPageToDataUrl } from "@/lib/processors/pdf-render";
import type { ManagedFileItem } from "@/components/tools/FileList";
import { FileList } from "@/components/tools/FileList";
import { IconButton } from "@/components/ui/IconButton";

interface CachedPdfPreview {
  dataUrl: string | null;
  pageCount: number;
  loading: boolean;
  error?: boolean;
}

export function MergePreviewGrid({
  items,
  rotations,
  onReorder,
  onRotate,
  onRemove,
}: {
  items: ManagedFileItem[];
  rotations: Record<string, number>;
  onReorder: (next: ManagedFileItem[]) => void;
  onRotate: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [previews, setPreviews] = useState<Record<string, CachedPdfPreview>>({});
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // Full multi-page lightbox modal state
  const [inspectItem, setInspectItem] = useState<ManagedFileItem | null>(null);
  const [inspectPageIndex, setInspectPageIndex] = useState(0);
  const [inspectPageCount, setInspectPageCount] = useState(1);
  const [inspectDataUrl, setInspectDataUrl] = useState<string | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  const startedIdsRef = useRef<Set<string>>(new Set());
  const dialogRef = useRef<HTMLDialogElement>(null);
  const holdTimerRef = useRef<number | null>(null);
  const touchStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    fromIndex: number;
    active: boolean;
    justDragged: boolean;
  } | null>(null);

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);
    onReorder(copy);
  };

  const moveItemRef = useRef(moveItem);
  useEffect(() => {
    moveItemRef.current = moveItem;
  });

  // Phone touch-and-hold (200ms) drag reordering across cards
  useEffect(() => {
    const clearHoldTimer = () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const ts = touchStateRef.current;
      if (!ts || ts.pointerId !== e.pointerId) return;

      if (!ts.active) {
        // Cancel hold if user started scrolling before 200ms hold completed
        const dx = Math.abs(e.clientX - ts.startX);
        const dy = Math.abs(e.clientY - ts.startY);
        if (dx > 10 || dy > 10) {
          clearHoldTimer();
          touchStateRef.current = null;
        }
        return;
      }

      e.preventDefault();
      const target = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest("[data-merge-card-index]") as HTMLElement | null;
      if (target) {
        const idxStr = target.getAttribute("data-merge-card-index");
        const nextHover = idxStr !== null ? Number(idxStr) : null;
        if (nextHover !== null && !Number.isNaN(nextHover)) {
          setHoverIndex(nextHover);
        }
      }
    };

    const handlePointerEnd = (e: PointerEvent) => {
      const ts = touchStateRef.current;
      if (!ts || ts.pointerId !== e.pointerId) return;
      clearHoldTimer();

      if (ts.active) {
        const target = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest("[data-merge-card-index]") as HTMLElement | null;
        const idxStr = target?.getAttribute("data-merge-card-index");
        const toIdx = idxStr ? Number(idxStr) : null;
        if (toIdx !== null && !Number.isNaN(toIdx) && toIdx !== ts.fromIndex) {
          moveItemRef.current(ts.fromIndex, toIdx);
        }
        ts.justDragged = true;
        window.setTimeout(() => {
          if (touchStateRef.current === ts) touchStateRef.current = null;
        }, 120);
        setDragIndex(null);
        setHoverIndex(null);
      } else {
        touchStateRef.current = null;
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: false });
    window.addEventListener("pointerup", handlePointerEnd);
    window.addEventListener("pointercancel", handlePointerEnd);
    return () => {
      clearHoldTimer();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerEnd);
      window.removeEventListener("pointercancel", handlePointerEnd);
    };
  }, []);

  const handleCardPointerDown = (e: React.PointerEvent, idx: number) => {
    // Only engage long-press reorder on touch/pen; desktop uses native drag + hover
    if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
    // Ignore taps directly on small action buttons so Remove / Rotate / Earlier stay instant
    if ((e.target as HTMLElement).closest("button[data-no-hold='true']")) return;

    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
    }

    const state = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      fromIndex: idx,
      active: false,
      justDragged: false,
    };
    touchStateRef.current = state;

    holdTimerRef.current = window.setTimeout(() => {
      if (touchStateRef.current !== state) return;
      state.active = true;
      setDragIndex(idx);
      setHoverIndex(idx);
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(18);
      }
    }, 200);
  };

  // Render Page 1 preview thumbnails lazily for newly added PDFs
  useEffect(() => {
    let cancelled = false;
    const toLoad = items.filter((item) => !startedIdsRef.current.has(item.id));
    if (toLoad.length === 0) return;

    for (const item of toLoad) {
      startedIdsRef.current.add(item.id);
    }

    setPreviews((prev) => {
      const next = { ...prev };
      for (const item of toLoad) {
        if (!next[item.id]) {
          next[item.id] = { dataUrl: null, pageCount: 0, loading: true };
        }
      }
      return next;
    });

    (async () => {
      for (const item of toLoad) {
        if (cancelled) break;
        try {
          const bytes = new Uint8Array(await item.file.arrayBuffer());
          const info = await getPdfInfoAndThumbnails(bytes, 1, 0.5);
          if (cancelled) return;
          setPreviews((prev) => ({
            ...prev,
            [item.id]: {
              dataUrl: info.thumbnails[0]?.dataUrl ?? null,
              pageCount: info.pageCount,
              loading: false,
            },
          }));
        } catch {
          if (cancelled) return;
          setPreviews((prev) => ({
            ...prev,
            [item.id]: {
              dataUrl: null,
              pageCount: 0,
              loading: false,
              error: true,
            },
          }));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [items]);

  // Modal lifecycle
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (inspectItem) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [inspectItem]);

  // Load high-res page inside inspector modal
  useEffect(() => {
    if (!inspectItem) return;
    let cancelled = false;

    (async () => {
      try {
        const bytes = new Uint8Array(await inspectItem.file.arrayBuffer());
        const info = await getPdfInfoAndThumbnails(bytes, 1, 0.35);
        const total = Math.max(1, info.pageCount);
        const safeIdx = Math.max(0, Math.min(total - 1, inspectPageIndex));
        const rendered = await renderPdfPageToDataUrl(bytes, safeIdx, 1.15);
        if (cancelled) return;
        setInspectPageCount(total);
        setInspectDataUrl(rendered.dataUrl);
      } catch {
        if (!cancelled) setInspectDataUrl(null);
      } finally {
        if (!cancelled) setInspectLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [inspectItem, inspectPageIndex]);

  const openInspector = (item: ManagedFileItem) => {
    setInspectPageIndex(0);
    setInspectPageCount(Math.max(1, previews[item.id]?.pageCount ?? 1));
    setInspectDataUrl(previews[item.id]?.dataUrl ?? null);
    setInspectLoading(true);
    setInspectItem(item);
  };

  const totalPagesKnown = items.reduce(
    (sum, item) => sum + (previews[item.id]?.pageCount ?? 0),
    0
  );

  return (
    <div className="space-y-3">
      {/* Toolbar Header: View toggle & order hint */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[var(--color-text-muted)]">
          Drag, touch &amp; hold on mobile, or use arrows to reorder
          {totalPagesKnown > 0 ? ` · ${totalPagesKnown} total pages` : ""}
        </span>

        <div
          role="group"
          aria-label="Preview layout view"
          className="inline-flex items-center rounded-[8px] border border-[var(--color-border-soft)] bg-white p-0.5"
        >
          <button
            type="button"
            aria-pressed={viewMode === "grid"}
            onClick={() => setViewMode("grid")}
            className={cn(
              "inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-xs font-semibold cursor-pointer wh-transition",
              viewMode === "grid"
                ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                : "text-[var(--color-text-muted)] hover:text-[var(--color-navy)]"
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Preview Grid</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "list"}
            onClick={() => setViewMode("list")}
            className={cn(
              "inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-xs font-semibold cursor-pointer wh-transition",
              viewMode === "list"
                ? "bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                : "text-[var(--color-text-muted)] hover:text-[var(--color-navy)]"
            )}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Compact List</span>
          </button>
        </div>
      </div>

      {viewMode === "list" ? (
        <FileList items={items} reorderable onReorder={onReorder} onRemove={onRemove} />
      ) : (
        <ul
          aria-label="PDF preview cards in merge order"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 sm:gap-4"
        >
          {items.map((item, idx) => {
            const preview = previews[item.id];
            const rot = rotations[item.id] ?? 0;
            const isDragging = dragIndex === idx;
            const isDropTarget = hoverIndex === idx && dragIndex !== null && dragIndex !== idx;

            return (
              <li
                key={item.id}
                data-merge-card-index={idx}
                draggable
                onPointerDown={(e) => handleCardPointerDown(e, idx)}
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (hoverIndex !== idx) setHoverIndex(idx);
                }}
                onDragLeave={() => {
                  if (hoverIndex === idx) setHoverIndex(null);
                }}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== idx) {
                    moveItem(dragIndex, idx);
                  }
                  setDragIndex(null);
                  setHoverIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setHoverIndex(null);
                }}
                className={cn(
                  "group relative flex flex-col rounded-[14px] border bg-white p-2.5 sm:p-3 wh-shadow wh-transition select-none",
                  isDropTarget
                    ? "border-[var(--color-electric-blue)] ring-2 ring-[var(--color-electric-blue)]/50 -translate-y-0.5"
                    : "border-[var(--color-border-soft)] hover:-translate-y-0.5 hover:border-[var(--color-electric-blue)]/80 hover:shadow-md",
                  isDragging && "opacity-75 scale-[1.02] ring-2 ring-[var(--color-electric-blue)] touch-none z-10"
                )}
              >
                {/* Top Badges & Quick Controls */}
                <div className="mb-2 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <span
                      className="hidden sm:inline-flex text-[var(--color-text-muted)] cursor-grab"
                      aria-hidden="true"
                      title="Drag to reorder"
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                    <span className="inline-flex items-center rounded-full bg-[var(--color-navy)] px-2 py-0.5 text-[11px] font-bold text-white">
                      #{idx + 1}
                    </span>
                    {preview && preview.pageCount > 0 && (
                      <span className="truncate rounded-full bg-[var(--color-bg-light)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-royal-blue)]">
                        {preview.pageCount}p
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <IconButton
                      data-no-hold="true"
                      aria-label={`Preview pages in ${item.file.name}`}
                      title="Inspect all pages"
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 min-h-7 min-w-7 p-0"
                      onClick={() => openInspector(item)}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      data-no-hold="true"
                      aria-label={`Rotate ${item.file.name} 90 degrees`}
                      title="Rotate 90°"
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 min-h-7 min-w-7 p-0"
                      onClick={() => onRotate(item.id)}
                    >
                      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      data-no-hold="true"
                      aria-label={`Remove ${item.file.name}`}
                      title="Remove PDF"
                      size="sm"
                      variant="destructive"
                      className="h-7 w-7 min-h-7 min-w-7 p-0 border-0"
                      onClick={() => onRemove(item.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </IconButton>
                  </div>
                </div>

                {/* Clickable First-Page Visual Preview Canvas */}
                <button
                  type="button"
                  onClick={() => {
                    if (touchStateRef.current?.justDragged) return;
                    openInspector(item);
                  }}
                  aria-label={`Inspect preview of ${item.file.name}`}
                  className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-2 cursor-pointer group/thumb"
                >
                  {!preview || preview.loading ? (
                    <div className="flex flex-col items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                      <Loader2 className="h-5 w-5 animate-spin text-[var(--color-electric-blue)]" aria-hidden="true" />
                      <span>Rendering...</span>
                    </div>
                  ) : preview.dataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={preview.dataUrl}
                      alt={`Page 1 preview of ${item.file.name}`}
                      className="max-h-full max-w-full rounded-[4px] bg-white object-contain shadow-sm wh-transition"
                      style={rot !== 0 ? { transform: `rotate(${rot}deg)` } : undefined}
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-center text-xs text-[var(--color-text-muted)]">
                      <FileText className="h-8 w-8 text-[var(--color-royal-blue)]" aria-hidden="true" />
                      <span>Locked / No preview</span>
                    </div>
                  )}

                  {rot !== 0 && (
                    <span className="absolute bottom-1.5 right-1.5 rounded bg-[#1E1E1E]/85 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {rot}°
                    </span>
                  )}
                  {isDropTarget && (
                    <span className="absolute inset-x-2 bottom-2 rounded-md bg-[#073BFA]/90 py-1 text-center text-[11px] font-bold text-white shadow-sm">
                      Drop here (#{idx + 1})
                    </span>
                  )}
                  {!isDragging && !isDropTarget && (
                    <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-[#1E1E1E]/75 px-1.5 py-0.5 text-[10px] font-semibold text-white opacity-0 group-hover:opacity-100 wh-transition">
                      Click to zoom
                    </span>
                  )}
                </button>

                {/* Filename, Size & Reorder Buttons */}
                <div className="mt-2.5 flex flex-col gap-2">
                  <div className="min-w-0">
                    <div
                      title={item.file.name}
                      className="truncate text-xs font-bold text-[var(--color-navy)]"
                    >
                      {item.file.name}
                    </div>
                    <div className="text-[11px] text-[var(--color-text-muted)]">
                      {formatBytes(item.file.size)}
                      {preview && preview.pageCount > 0
                        ? ` · ${preview.pageCount} page${preview.pageCount === 1 ? "" : "s"}`
                        : ""}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 border-t border-[var(--color-border-soft)]/70 pt-2">
                    <button
                      data-no-hold="true"
                      type="button"
                      aria-label={`Move ${item.file.name} earlier`}
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, idx - 1)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-[6px] border border-[var(--color-border-soft)] bg-white py-1 text-[11px] font-semibold text-[var(--color-navy)] hover:border-[var(--color-electric-blue)] disabled:opacity-40 cursor-pointer wh-transition"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Earlier</span>
                    </button>
                    <button
                      data-no-hold="true"
                      type="button"
                      aria-label={`Move ${item.file.name} later`}
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(idx, idx + 1)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-[6px] border border-[var(--color-border-soft)] bg-white py-1 text-[11px] font-semibold text-[var(--color-navy)] hover:border-[var(--color-electric-blue)] disabled:opacity-40 cursor-pointer wh-transition"
                    >
                      <span>Later</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Full Multi-Page Inspector Modal */}
      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setInspectItem(null);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) setInspectItem(null);
        }}
        aria-label={inspectItem ? `Preview ${inspectItem.file.name}` : "PDF page preview"}
        className="wh-dialog max-w-2xl"
      >
        {inspectItem && (
          <div className="flex flex-col p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border-soft)] pb-3">
              <div className="min-w-0">
                <h3 className="truncate text-sm sm:text-base font-bold text-[var(--color-navy)]">
                  {inspectItem.file.name}
                </h3>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Page {inspectPageIndex + 1} of {inspectPageCount}
                  {(rotations[inspectItem.id] ?? 0) !== 0
                    ? ` · Rotated ${rotations[inspectItem.id]}°`
                    : ""}
                </p>
              </div>
              <IconButton
                aria-label="Close preview modal"
                size="sm"
                variant="secondary"
                onClick={() => setInspectItem(null)}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </div>

            <div className="relative flex min-h-[320px] max-h-[65dvh] items-center justify-center overflow-auto rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-3">
              {inspectLoading ? (
                <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
                  <Loader2 className="h-5 w-5 animate-spin text-[var(--color-electric-blue)]" aria-hidden="true" />
                  <span>Loading page preview...</span>
                </div>
              ) : inspectDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={inspectDataUrl}
                  alt={`Page ${inspectPageIndex + 1} of ${inspectItem.file.name}`}
                  className="max-h-[58dvh] w-auto rounded-[4px] bg-white object-contain shadow-md"
                  style={
                    (rotations[inspectItem.id] ?? 0) !== 0
                      ? { transform: `rotate(${rotations[inspectItem.id]}deg)` }
                      : undefined
                  }
                />
              ) : (
                <p className="text-sm text-[var(--color-text-muted)]">
                  Preview unavailable (password-protected or unreadable page).
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => onRotate(inspectItem.id)}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-navy)] hover:border-[var(--color-electric-blue)] cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rotate 90°</span>
              </button>

              {inspectPageCount > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={inspectPageIndex === 0}
                    onClick={() => {
                      setInspectLoading(true);
                      setInspectPageIndex((p) => Math.max(0, p - 1));
                    }}
                    className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-navy)] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={inspectPageIndex >= inspectPageCount - 1}
                    onClick={() => {
                      setInspectLoading(true);
                      setInspectPageIndex((p) => Math.min(inspectPageCount - 1, p + 1));
                    }}
                    className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-navy)] disabled:opacity-40 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
