"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { ShieldCheck, AlertTriangle } from "lucide-react";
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
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  useEffect(() => {
    if (acceptedExtensions.some((ext) => ext.toLowerCase() === ".pdf")) {
      prewarmToolEngines("pdf");
    }
  }, [acceptedExtensions]);

  const acceptString = [...acceptedExtensions, ...acceptedMimeTypes].join(",");

  const handleIncoming = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    setWarningMsg(null);
    setValidating(true);

    try {
      const candidates = multiple ? Array.from(fileList) : [fileList[0]];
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
  };

  return (
    <div className={cn("w-full space-y-3", className)}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleIncoming(e.dataTransfer.files);
        }}
        className={cn(
          "wh-transition flex flex-col items-center justify-center rounded-[16px] border-2 border-dashed px-3.5 py-6 sm:px-6 sm:py-12 text-center",
          isDragging
            ? "border-[var(--color-electric-blue)] bg-[#E8F2FF]"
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

        <div className="w-full sm:w-auto">
          <Button
            type="button"
            variant="primary"
            size="lg"
            isLoading={validating}
            loadingLabel="Checking file..."
            onClick={() => inputRef.current?.click()}
            className="w-full sm:w-auto sm:min-w-[260px] min-h-12 sm:min-h-14 rounded-[12px] px-5 sm:px-10 py-3 sm:py-4 text-[0.95rem] sm:text-lg font-extrabold shadow-md"
          >
            {label ?? (multiple ? t("common.chooseFiles") : "Select file")}
          </Button>
        </div>

        <p className="mt-2.5 sm:mt-3 text-xs sm:text-sm font-medium text-[var(--color-navy)]/80">
          {helperText ?? `${t("common.dropHint")} (${acceptedExtensions.join(", ")})`}
        </p>

        <div className="mt-3 sm:mt-4 flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-semibold text-[var(--color-navy)]/80">
          <ShieldCheck className="h-4 w-4 text-[var(--color-success)] shrink-0" aria-hidden="true" />
          <span>100% Free · No data saved or uploaded · Works on your device ({maxRecommendedMb} MB max)</span>
        </div>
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
