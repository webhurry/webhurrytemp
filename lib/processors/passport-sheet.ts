import { PDFDocument } from "@cantoo/pdf-lib";
import { removeImageBackground, type BgRemoveMode } from "./bg-remove";
import {
  createFastCanvas,
  decodeImageFast,
  encodeFastCanvas,
  mmToPixels,
} from "./image-core";
import {
  computeAutoPassportCropRect,
  detectFacesInCanvas,
  type DetectedFaceBox,
} from "./vision-ai";

export type SheetPaperId = "A4" | "4x6" | "Letter";
export type PassportPresetId = "india-35x45" | "us-51x51" | "stamp-25x35" | "custom";
export type SheetExportFormat = "application/pdf" | "image/jpeg" | "image/png";

export const SHEET_PAPERS: Record<
  SheetPaperId,
  { label: string; widthMm: number; heightMm: number }
> = {
  A4: { label: "A4 Paper (210 × 297 mm)", widthMm: 210, heightMm: 297 },
  "4x6": { label: "4 × 6 Photo Paper (102 × 152 mm)", widthMm: 101.6, heightMm: 152.4 },
  Letter: { label: "Letter (216 × 279 mm)", widthMm: 215.9, heightMm: 279.4 },
};

export const PASSPORT_PHOTO_PRESETS: Record<
  Exclude<PassportPresetId, "custom">,
  { label: string; widthMm: number; heightMm: number }
> = {
  "india-35x45": { label: "India Passport / Visa (35 × 45 mm)", widthMm: 35, heightMm: 45 },
  "us-51x51": { label: "US Visa / 2×2 in (51 × 51 mm)", widthMm: 51, heightMm: 51 },
  "stamp-25x35": { label: "Stamp / Admit Card (25 × 35 mm)", widthMm: 25, heightMm: 35 },
};

export interface SheetLayoutOptions {
  paper: SheetPaperId;
  photoWidthMm: number;
  photoHeightMm: number;
  gapMm: number;
  pageMarginMm: number;
  copies: number | "fill";
  dpi?: number;
}

export interface SheetTilePosition {
  index: number;
  col: number;
  row: number;
  xMm: number;
  yMm: number;
  xPx: number;
  yPx: number;
}

export interface SheetLayoutResult {
  paperWidthMm: number;
  paperHeightMm: number;
  paperWidthPx: number;
  paperHeightPx: number;
  photoWidthMm: number;
  photoHeightMm: number;
  photoWidthPx: number;
  photoHeightPx: number;
  gapMm: number;
  pageMarginMm: number;
  cols: number;
  rows: number;
  maxCopies: number;
  placedCopies: number;
  positions: SheetTilePosition[];
}

export function calculateSheetGridLayout(opts: SheetLayoutOptions): SheetLayoutResult {
  const paper = SHEET_PAPERS[opts.paper];
  const dpi = opts.dpi ?? 300;
  const photoWidthMm = Math.max(10, Math.min(paper.widthMm - 4, opts.photoWidthMm));
  const photoHeightMm = Math.max(10, Math.min(paper.heightMm - 4, opts.photoHeightMm));
  const gapMm = Math.max(0, Math.min(25, opts.gapMm));
  const pageMarginMm = Math.max(2, Math.min(35, opts.pageMarginMm));

  const usableW = Math.max(photoWidthMm, paper.widthMm - pageMarginMm * 2);
  const usableH = Math.max(photoHeightMm, paper.heightMm - pageMarginMm * 2);

  const cols = Math.max(
    1,
    Math.floor((usableW + gapMm + 0.01) / (photoWidthMm + gapMm))
  );
  const rows = Math.max(
    1,
    Math.floor((usableH + gapMm + 0.01) / (photoHeightMm + gapMm))
  );
  const maxCopies = cols * rows;
  const placedCopies =
    opts.copies === "fill"
      ? maxCopies
      : Math.max(1, Math.min(maxCopies, Math.floor(opts.copies)));

  const gridTotalWMm = cols * photoWidthMm + (cols - 1) * gapMm;
  const startXMm = Math.max(pageMarginMm, (paper.widthMm - gridTotalWMm) / 2);
  const startYMm = pageMarginMm;

  const positions: SheetTilePosition[] = [];
  for (let i = 0; i < placedCopies; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const xMm = startXMm + col * (photoWidthMm + gapMm);
    const yMm = startYMm + row * (photoHeightMm + gapMm);
    positions.push({
      index: i,
      col,
      row,
      xMm,
      yMm,
      xPx: mmToPixels(xMm, dpi),
      yPx: mmToPixels(yMm, dpi),
    });
  }

  return {
    paperWidthMm: paper.widthMm,
    paperHeightMm: paper.heightMm,
    paperWidthPx: mmToPixels(paper.widthMm, dpi),
    paperHeightPx: mmToPixels(paper.heightMm, dpi),
    photoWidthMm,
    photoHeightMm,
    photoWidthPx: mmToPixels(photoWidthMm, dpi),
    photoHeightPx: mmToPixels(photoHeightMm, dpi),
    gapMm,
    pageMarginMm,
    cols,
    rows,
    maxCopies,
    placedCopies,
    positions,
  };
}

export interface PassportSheetGenerateOptions extends SheetLayoutOptions {
  autoDetectFace?: boolean;
  changeBackground: boolean;
  bgColor: string;
  bgMode: BgRemoveMode;
  bgSensitivity: number;
  showBorder: boolean;
  borderColor: string;
  borderThicknessMm: number;
  showCutGuides: boolean;
  outputFormat: SheetExportFormat;
}

export interface PassportSheetOutput {
  blob: Blob;
  previewBlob: Blob;
  layout: SheetLayoutResult;
  facesDetected: number;
  usedFaceFraming: boolean;
}

function mmToPoints(mm: number): number {
  return (mm / 25.4) * 72;
}

export async function generatePassportPhotoSheet(
  file: File,
  options: PassportSheetGenerateOptions
): Promise<PassportSheetOutput> {
  const dpi = options.dpi ?? 300;
  const layout = calculateSheetGridLayout({ ...options, dpi });

  // Optionally detect faces first on an HTMLCanvasElement for smart passport framing
  let detectedFaces: DetectedFaceBox[] = [];
  if (options.autoDetectFace !== false && typeof document !== "undefined") {
    const rawDecoded = await decodeImageFast(file);
    try {
      const detectCanvas = document.createElement("canvas");
      detectCanvas.width = rawDecoded.width;
      detectCanvas.height = rawDecoded.height;
      const dCtx = detectCanvas.getContext("2d");
      if (dCtx) {
        dCtx.drawImage(rawDecoded.source, 0, 0);
        detectedFaces = await detectFacesInCanvas(detectCanvas);
      }
    } finally {
      rawDecoded.cleanup();
    }
  }

  let sourceFile = file;
  if (options.changeBackground) {
    const cutout = await removeImageBackground(file, {
      mode: options.bgMode,
      sensitivity: options.bgSensitivity,
      edgeFeather: 1.5,
      removeInnerHoles: false,
      bgFill: options.bgColor || "#FFFFFF",
      outputFormat: "image/png",
    });
    sourceFile = new File([cutout.blob], "prepared-passport-photo.png", {
      type: "image/png",
    });
  }

  const decoded = await decodeImageFast(sourceFile);
  try {
    // Frame cleanly around detected face & shoulders (or center-cover if no face found)
    const tileW = layout.photoWidthPx;
    const tileH = layout.photoHeightPx;
    const tileSurface = createFastCanvas(tileW, tileH);
    tileSurface.ctx.fillStyle = "#FFFFFF";
    tileSurface.ctx.fillRect(0, 0, tileW, tileH);

    const cropRect = computeAutoPassportCropRect(
      decoded.width,
      decoded.height,
      tileW,
      tileH,
      options.autoDetectFace !== false ? detectedFaces : []
    );

    tileSurface.ctx.imageSmoothingEnabled = true;
    tileSurface.ctx.imageSmoothingQuality = "high";
    tileSurface.ctx.drawImage(
      decoded.source,
      cropRect.sx,
      cropRect.sy,
      cropRect.sw,
      cropRect.sh,
      0,
      0,
      tileW,
      tileH
    );

    // Draw full 300 DPI print sheet canvas
    const sheetSurface = createFastCanvas(layout.paperWidthPx, layout.paperHeightPx);
    const sCtx = sheetSurface.ctx;
    sCtx.fillStyle = "#FFFFFF";
    sCtx.fillRect(0, 0, layout.paperWidthPx, layout.paperHeightPx);

    const borderPx = options.showBorder
      ? Math.max(1, mmToPixels(Math.max(0.2, options.borderThicknessMm), dpi))
      : 0;

    for (const pos of layout.positions) {
      sCtx.drawImage(
        tileSurface.canvas as CanvasImageSource,
        pos.xPx,
        pos.yPx,
        tileW,
        tileH
      );

      if (options.showBorder && borderPx > 0) {
        sCtx.save();
        sCtx.strokeStyle = options.borderColor || "#334155";
        sCtx.lineWidth = borderPx;
        sCtx.strokeRect(
          pos.xPx + borderPx / 2,
          pos.yPx + borderPx / 2,
          tileW - borderPx,
          tileH - borderPx
        );
        sCtx.restore();
      }

      if (options.showCutGuides) {
        const tick = Math.max(6, Math.round(tileW * 0.03));
        sCtx.save();
        sCtx.strokeStyle = "#94A3B8";
        sCtx.lineWidth = 1.5;
        sCtx.setLineDash([4, 4]);
        sCtx.strokeRect(pos.xPx - 1, pos.yPx - 1, tileW + 2, tileH + 2);
        sCtx.setLineDash([]);
        // Corner ticks
        sCtx.beginPath();
        sCtx.moveTo(pos.xPx - tick, pos.yPx);
        sCtx.lineTo(pos.xPx, pos.yPx);
        sCtx.lineTo(pos.xPx, pos.yPx - tick);
        sCtx.stroke();
        sCtx.restore();
      }
    }

    const previewBlob = await encodeFastCanvas(sheetSurface.canvas, "image/jpeg", 0.9);

    if (options.outputFormat === "application/pdf") {
      const sheetPngBlob = await encodeFastCanvas(sheetSurface.canvas, "image/png", 1.0);
      const pngBytes = new Uint8Array(await sheetPngBlob.arrayBuffer());
      const doc = await PDFDocument.create();
      const embedded = await doc.embedPng(pngBytes);
      const pageW = mmToPoints(layout.paperWidthMm);
      const pageH = mmToPoints(layout.paperHeightMm);
      const page = doc.addPage([pageW, pageH]);
      page.drawImage(embedded, { x: 0, y: 0, width: pageW, height: pageH });
      const pdfBytes = await doc.save({ useObjectStreams: false });
      return {
        blob: new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }),
        previewBlob,
        layout,
        facesDetected: detectedFaces.length,
        usedFaceFraming: cropRect.usedFaceDetection,
      };
    }

    const imgBlob = await encodeFastCanvas(
      sheetSurface.canvas,
      options.outputFormat,
      options.outputFormat === "image/jpeg" ? 0.96 : 1.0
    );
    return {
      blob: imgBlob,
      previewBlob,
      layout,
      facesDetected: detectedFaces.length,
      usedFaceFraming: cropRect.usedFaceDetection,
    };
  } finally {
    decoded.cleanup();
  }
}
