"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Trash2 } from "lucide-react";
import { formatBytes } from "@/lib/utils";
import { FileThumbnail } from "./FileThumbnail";
import { IconButton } from "@/components/ui/IconButton";

export interface ManagedFileItem {
  id: string;
  file: File;
  meta?: string;
}

export function FileList({
  items,
  reorderable = true,
  onReorder,
  onRemove,
}: {
  items: ManagedFileItem[];
  reorderable?: boolean;
  onReorder?: (next: ManagedFileItem[]) => void;
  onRemove: (id: string) => void;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (!onReorder || toIndex < 0 || toIndex >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);
    onReorder(copy);
  };

  return (
    <ul className="space-y-2.5" aria-label="Selected files">
      {items.map((item, idx) => (
        <li
          key={item.id}
          draggable={reorderable}
          onDragStart={() => setDragIndex(idx)}
          onDragOver={(e) => {
            if (!reorderable) return;
            e.preventDefault();
          }}
          onDrop={() => {
            if (!reorderable || dragIndex === null || dragIndex === idx) return;
            moveItem(dragIndex, idx);
            setDragIndex(null);
          }}
          onDragEnd={() => setDragIndex(null)}
          className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--color-border-soft)] bg-white p-3 wh-shadow"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {reorderable && (
              <span
                className="hidden sm:inline-flex text-[var(--color-text-muted)] cursor-grab"
                aria-hidden="true"
              >
                <GripVertical className="h-5 w-5" />
              </span>
            )}
            <FileThumbnail file={item.file} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-[var(--color-navy)]">
                {idx + 1}. {item.file.name}
              </div>
              <div className="text-xs text-[var(--color-text-muted)]">
                {formatBytes(item.file.size)}
                {item.meta ? ` · ${item.meta}` : ""}
              </div>
            </div>
          </div>

          <div className="flex w-full sm:w-auto items-center justify-end gap-1 border-t border-[var(--color-border-soft)]/70 pt-2 sm:border-0 sm:pt-0">
            {reorderable && onReorder && (
              <>
                <IconButton
                  aria-label={`Move ${item.file.name} up`}
                  size="sm"
                  variant="secondary"
                  disabled={idx === 0}
                  onClick={() => moveItem(idx, idx - 1)}
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </IconButton>
                <IconButton
                  aria-label={`Move ${item.file.name} down`}
                  size="sm"
                  variant="secondary"
                  disabled={idx === items.length - 1}
                  onClick={() => moveItem(idx, idx + 1)}
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </IconButton>
              </>
            )}
            <IconButton
              aria-label={`Remove ${item.file.name}`}
              size="sm"
              variant="destructive"
              onClick={() => onRemove(item.id)}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </div>
        </li>
      ))}
    </ul>
  );
}
