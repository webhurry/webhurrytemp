"use client";

import React, { useEffect } from "react";
import type { ToolDefinition } from "@/lib/tool-types";
import { recordRecentToolSlug } from "@/lib/recent-tools";
import { trackToolEvent } from "@/lib/analytics";
import { PdfOrganizeWorkspace } from "./PdfOrganizeWorkspace";
import { PdfSecurityWorkspace } from "./PdfSecurityWorkspace";
import { ConvertWorkspace } from "./ConvertWorkspace";
import { ImageWorkspace } from "./ImageWorkspace";
import { IndianDocsWorkspace } from "./IndianDocsWorkspace";
import { DriveSearchWorkspace } from "./DriveSearchWorkspace";
import { AiDetectorWorkspace } from "./AiDetectorWorkspace";
import { PassportSheetWorkspace } from "./PassportSheetWorkspace";
import { EmiCalculatorWorkspace } from "./EmiCalculatorWorkspace";
import { WatermarkRemoveWorkspace } from "./WatermarkRemoveWorkspace";
import { FileOpenerWorkspace } from "./FileOpenerWorkspace";
import { LinkedinRewindWorkspace } from "./LinkedinRewindWorkspace";

const PDF_ORGANIZE_MODES = new Set([
  "merge-pdf",
  "split-pdf",
  "compress-pdf",
  "rotate-pdf",
  "reorder-pdf",
  "delete-pdf-pages",
  "extract-pdf-pages",
  "duplicate-pdf-pages",
  "crop-pdf",
  "resize-pdf",
  "add-page-numbers",
  "add-watermark",
  "flatten-pdf",
  "repair-pdf",
]);

const PDF_SECURITY_MODES = new Set([
  "protect-pdf",
  "unlock-pdf",
  "pdf-metadata-editor",
  "pdf-health-checker",
  "redact-pdf",
  "sign-pdf",
]);

const CONVERT_MODES = new Set([
  "pdf-to-image",
  "pdf-to-text",
  "pdf-to-html",
  "image-to-pdf",
  "text-to-pdf",
  "word-to-pdf",
  "pdf-to-word",
  "excel-to-pdf",
  "pdf-to-excel",
  "ppt-to-pdf",
]);

const IMAGE_MODES = new Set([
  "compress-image",
  "resize-image",
  "crop-image",
  "rotate-image",
  "convert-image",
  "remove-background",
]);

export function ToolWorkspaceRouter({ tool }: { tool: ToolDefinition }) {
  useEffect(() => {
    recordRecentToolSlug(tool.slug);
    trackToolEvent("tool_opened", { tool_slug: tool.slug, category: tool.category });
  }, [tool.slug, tool.category]);

  if (PDF_ORGANIZE_MODES.has(tool.interactionMode)) {
    return <PdfOrganizeWorkspace tool={tool} />;
  }
  if (PDF_SECURITY_MODES.has(tool.interactionMode)) {
    return <PdfSecurityWorkspace tool={tool} />;
  }
  if (CONVERT_MODES.has(tool.interactionMode)) {
    return <ConvertWorkspace tool={tool} />;
  }
  if (IMAGE_MODES.has(tool.interactionMode)) {
    return <ImageWorkspace tool={tool} />;
  }
  if (tool.interactionMode === "drive-search") {
    return <DriveSearchWorkspace tool={tool} />;
  }
  if (tool.interactionMode === "ai-content-detector") {
    return <AiDetectorWorkspace tool={tool} />;
  }
  if (tool.interactionMode === "passport-photo-sheet") {
    return <PassportSheetWorkspace tool={tool} />;
  }
  if (tool.interactionMode === "emi-calculator") {
    return <EmiCalculatorWorkspace tool={tool} />;
  }
  if (tool.interactionMode === "watermark-remover") {
    return <WatermarkRemoveWorkspace tool={tool} />;
  }
  if (tool.interactionMode === "file-opener") {
    return <FileOpenerWorkspace tool={tool} />;
  }
  if (tool.interactionMode === "linkedin-rewind") {
    return <LinkedinRewindWorkspace tool={tool} />;
  }
  return <IndianDocsWorkspace tool={tool} />;
}
