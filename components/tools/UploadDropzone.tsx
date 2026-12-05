"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { ShieldCheck, AlertTriangle, ClipboardPaste, UploadCloud } from "lucide-react";
import { validateUploadedFile } from "@/lib/processors/validation";
import { prewarmToolEngines } from "@/lib/processors/prewarm";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface UploadDropzoneProps {
  acceptedExtensions: string[];
  acceptedMimeTypes: string[];
  maxRecommendedMb: number;
  multiple?: boolean;
  label?: string;
  helperText?: string;
  onFilesAccepted: (files: File[]) => void;
  className?: string;
}

export function UploadDropzone({
  acceptedExtensions,
  acceptedMimeTypes,
  maxRecommendedMb,
  multiple = false,
  label,
  helperText,
  onFilesAccepted,
  className,
}: UploadDropzoneProps) {
  const { t } = useI18n();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  useEffect(() => {
    if (acceptedExtensions.some((ext) => ext.toLowerCase() === ".pdf")) {
      prewarmToolEngines("pdf");
    }
  }, [acceptedExtensions]);

  const acceptsAll = acceptedExtensions.length === 0 || acceptedExtensions.includes("*");
  const acceptString = acceptsAll ? undefined : [...acceptedExtensions, ...acceptedMimeTypes].join(",");

  const handleIncoming = useCallback(
    async (fileList: FileList | File[] | null) => {
      if (!fileList || fileList.length === 0) return;
      setErrorMsg(null);
      setWarningMsg(null);
      setValidating(true);

      try {
        const rawArray = Array.isArray(fileList) ? fileList : Array.from(fileList);
        const candidates = multiple ? rawArray : [rawArray[0]];
        const accepted: File[] = [];
        const errors: string[] = [];
        const warnings: string[] = [];

        for (const file of candidates) {
          const res = await validateUploadedFile(file, acceptedExtensions, maxRecommendedMb);
          if (res.valid) {
            accepted.push(file);
            if (res.warning) warnings.push(res.warning);
          } else if (res.error) {
            errors.push(res.error);
          }
        }

        if (errors.length > 0) {
          setErrorMsg(errors.join(" "));
        }
        if (warnings.length > 0) {
          setWarningMsg(warnings.join(" "));
        }
        if (accepted.length > 0) {
          onFilesAccepted(accepted);
        }
      } finally {
        setValidating(false);
        if (inputRef.current) {
          inputRef.current.value = "";
        }
      }
    },
    [acceptedExtensions, maxRecommendedMb, multiple, onFilesAccepted]
  );

  // Global Ctrl+V / Cmd+V clipboard file & screenshot paste support while dropzone is active
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        if ((target as HTMLInputElement).type !== "file") return;
      }

      const dt = e.clipboardData;
      if (!dt) return;

      const collected: File[] = [];
      if (dt.files && dt.files.length > 0) {
        collected.push(...Array.from(dt.files));
      } else if (dt.items && dt.items.length > 0) {
        for (let i = 0; i < dt.items.length; i++) {
          const item = dt.items[i];
          if (item.kind === "file") {
            const blobFile = item.getAsFile();
            if (blobFile) {
              const ext = blobFile.type.split("/")[1]?.replace("jpeg", "jpg") || "png";
              const normalizedName =
                blobFile.name && blobFile.name !== "image.png"
                  ? blobFile.name
                  : `pasted-${Date.now()}-${i + 1}.${ext}`;
              collected.push(
                new File([blobFile], normalizedName, {
                  type: blobFile.type || "image/png",
                })
              );
            }
          }
        }
      }

      if (collected.length > 0) {
        e.preventDefault();
        void handleIncoming(collected);
      }
    };

    // Prevent accidental tab navigation if user drops slightly over page edges while dragging
    const onWindowDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes("Files")) {
        e.preventDefault();
      }
    };
    const onWindowDrop = (e: DragEvent) => {
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        e.preventDefault();
      }
    };

    window.addEventListener("paste", onPaste);
    window.addEventListener("dragover", onWindowDragOver);
    window.addEventListener("drop", onWindowDrop);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("dragover", onWindowDragOver);
      window.removeEventListener("drop", onWindowDrop);
    };
  }, [handleIncoming]);

  const handleClipboardButtonClick = async () => {
    setErrorMsg(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.clipboard ||
      typeof navigator.clipboard.read !== "function"
    ) {
      setErrorMsg("Copy an image or file on your laptop, then press Ctrl+V (or Cmd+V on Mac) anywhere here.");
      return;
    }

    try {
      const clipItems = await navigator.clipboard.read();
      const collected: File[] = [];
      let count = 0;
      for (const clip of clipItems) {
        const mime = clip.types.find((t) => t.startsWith("image/") || t === "application/pdf");
        if (!mime) continue;
        const blob = await clip.getType(mime);
        const ext =
          mime === "application/pdf"
            ? "pdf"
            : mime.split("/")[1]?.replace("jpeg", "jpg") || "png";
        count += 1;
        collected.push(new File([blob], `pasted-file-${count}.${ext}`, { type: mime }));
      }
      if (collected.length === 0) {
        setErrorMsg("No image or PDF found on your clipboard. Copy a file or screenshot first, then press Ctrl+V / Cmd+V.");
        return;
      }
      await handleIncoming(collected);
    } catch {
      setErrorMsg("Press Ctrl+V (Windows) or Cmd+V (Mac) directly to paste files or screenshots from clipboard.");
    }
  };

  return (
    <div className={cn("w-full space-y-3", className)}>
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          dragDepthRef.current += 1;
          setIsDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
          if (dragDepthRef.current === 0) {
            setIsDragging(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          dragDepthRef.current = 0;
          setIsDragging(false);
          void handleIncoming(e.dataTransfer.files);
        }}
        className={cn(
          "wh-transition relative flex flex-col items-center justify-center rounded-[16px] border-2 border-dashed px-3.5 py-6 sm:px-6 sm:py-12 text-center",
          isDragging
            ? "border-[var(--color-electric-blue)] bg-[var(--color-bg-light)] ring-4 ring-[var(--color-electric-blue)]/25 scale-[1.01] shadow-md"
            : "border-[var(--color-border-soft)] bg-[var(--color-bg-light)] hover:border-[var(--color-electric-blue)]"
        )}
      >
        <label htmlFor={inputId} className="visually-hidden">
          {label ?? (multiple ? "Select or drop your files" : "Select or drop your file")}
        </label>

        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={acceptString}
          multiple={multiple}
          onChange={(e) => void handleIncoming(e.target.files)}
          className="visually-hidden"
        />

        {isDragging ? (
          <div className="flex flex-col items-center gap-2 py-3 text-[var(--color-royal-blue)]">
            <UploadCloud className="h-10 w-10 animate-bounce" aria-hidden="true" />
            <p className="text-base sm:text-lg font-extrabold">Release to drop &amp; open file(s)</p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-center gap-2.5 w-full sm:w-auto">
              <Button
                type="button"
                variant="primary"
                size="lg"
                isLoading={validating}
                loadingLabel="Checking file..."
                onClick={() => inputRef.current?.click()}
                className="w-full sm:w-auto sm:min-w-[240px] min-h-12 sm:min-h-14 rounded-[12px] px-5 sm:px-9 py-3 sm:py-4 text-[0.95rem] sm:text-lg font-extrabold shadow-md"
              >
                {label ?? (multiple ? t("common.chooseFiles") : "Select file")}
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={() => void handleClipboardButtonClick()}
                className="w-full sm:w-auto min-h-12 sm:min-h-14 rounded-[12px] px-4 text-sm font-bold"
              >
                <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
                <span>Paste (Ctrl+V / Cmd+V)</span>
              </Button>
            </div>

            <p className="mt-2.5 sm:mt-3 text-xs sm:text-sm font-medium text-[var(--color-navy)]/80">
              {helperText ??
                `${t("common.dropHint")} from your folder, or press Ctrl+V / Cmd+V to paste (${acceptsAll ? "any file type — PDF, Office, Image, Media, ZIP, Code" : acceptedExtensions.join(", ")})`}
            </p>

            <div className="mt-3 sm:mt-4 flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-semibold text-[var(--color-navy)]/80">
              <ShieldCheck className="h-4 w-4 text-[var(--color-success)] shrink-0" aria-hidden="true" />
              <span>100% Free · No data saved or uploaded · Works on your device ({maxRecommendedMb} MB max)</span>
            </div>
          </>
        )}
      </div>

      {warningMsg && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[8px] border border-[#FDE68A] bg-[var(--color-warning-bg)] p-3.5 text-sm text-[var(--color-warning-dark)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{warningMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[8px] border border-[#FECACA] bg-[var(--color-error-bg)] p-3.5 text-sm text-[var(--color-error)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}
