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

export type SheetPackAlignment = "top-left" | "left-column" | "top-right" | "center";

export interface SheetLayoutOptions {
  paper: SheetPaperId;
  photoWidthMm: number;
  photoHeightMm: number;
  gapMm: number;
  pageMarginMm: number;
  copies: number | "fill";
  dpi?: number;
  packAlignment?: SheetPackAlignment;
  autoRotateTile?: boolean;
  fitCountOnSheet?: boolean;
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
  packAlignment: SheetPackAlignment;
  rotatedTile: boolean;
  wasCompacted: boolean;
  usedWidthMm: number;
  usedHeightMm: number;
  savedBottomMm: number;
  savedRightMm: number;
  savedAreaPct: number;
}

function computeGridCapacity(
  paperW: number,
  paperH: number,
  tileW: number,
  tileH: number,
  gap: number,
  margin: number
): { cols: number; rows: number; max: number } {
  const usableW = Math.max(tileW, paperW - margin * 2);
  const usableH = Math.max(tileH, paperH - margin * 2);
  const cols = Math.max(1, Math.floor((usableW + gap + 0.01) / (tileW + gap)));
  const rows = Math.max(1, Math.floor((usableH + gap + 0.01) / (tileH + gap)));
  return { cols, rows, max: cols * rows };
}

export function calculateSheetGridLayout(opts: SheetLayoutOptions): SheetLayoutResult {
  const paper = SHEET_PAPERS[opts.paper];
  const dpi = opts.dpi ?? 300;
  const packAlignment: SheetPackAlignment = opts.packAlignment ?? "top-left";
  const basePhotoW = Math.max(10, Math.min(paper.widthMm - 4, opts.photoWidthMm));
  const basePhotoH = Math.max(10, Math.min(paper.heightMm - 4, opts.photoHeightMm));
  let gapMm = Math.max(0, Math.min(25, opts.gapMm));
  let pageMarginMm = Math.max(2, Math.min(35, opts.pageMarginMm));

  let tileW = basePhotoW;
  let tileH = basePhotoH;
  let rotatedTile = false;
  let wasCompacted = false;

  let grid = computeGridCapacity(paper.widthMm, paper.heightMm, tileW, tileH, gapMm, pageMarginMm);

  const requestedTarget =
    opts.copies === "fill" ? grid.max : Math.max(1, Math.floor(opts.copies));

  // Optional smart paper-saver rotation when fitting requested/max photos
  if (opts.autoRotateTile && basePhotoW !== basePhotoH) {
    const rotGrid = computeGridCapacity(
      paper.widthMm,
      paper.heightMm,
      basePhotoH,
      basePhotoW,
      gapMm,
      pageMarginMm
    );
    if (
      (opts.copies === "fill" && rotGrid.max > grid.max) ||
      (requestedTarget > grid.max && rotGrid.max >= requestedTarget) ||
      (requestedTarget > grid.max && rotGrid.max > grid.max)
    ) {
      tileW = basePhotoH;
      tileH = basePhotoW;
      rotatedTile = true;
      grid = rotGrid;
    }
  }

  // If user requested more copies (e.g. 30, 36, 40) than default spacing allows and fitCountOnSheet is enabled,
  // first pack margins/gap tightly, then check rotated pack, then scale tile proportionally only if needed.
  if (opts.fitCountOnSheet && opts.copies !== "fill" && requestedTarget > grid.max) {
    const tightMargin = Math.min(pageMarginMm, 4);
    const tightGap = Math.min(gapMm, 1.5);
    const normalTight = computeGridCapacity(
      paper.widthMm,
      paper.heightMm,
      basePhotoW,
      basePhotoH,
      tightGap,
      tightMargin
    );
    const rotTight =
      basePhotoW !== basePhotoH
        ? computeGridCapacity(
            paper.widthMm,
            paper.heightMm,
            basePhotoH,
            basePhotoW,
            tightGap,
            tightMargin
          )
        : normalTight;

    pageMarginMm = tightMargin;
    gapMm = tightGap;
    wasCompacted = true;

    if (rotTight.max >= requestedTarget && rotTight.max > normalTight.max) {
      tileW = basePhotoH;
      tileH = basePhotoW;
      rotatedTile = true;
      grid = rotTight;
    } else if (normalTight.max >= requestedTarget) {
      tileW = basePhotoW;
      tileH = basePhotoH;
      rotatedTile = false;
      grid = normalTight;
    } else {
      // Find minimum scale grid that accommodates requestedTarget cleanly on 1 sheet
      let bestCols = normalTight.cols;
      let bestRows = normalTight.rows;
      let bestTileW = basePhotoW;
      let bestTileH = basePhotoH;
      let bestScale = 0;
      let bestRotated = false;

      const orientations: Array<{ w: number; h: number; rot: boolean }> = [
        { w: basePhotoW, h: basePhotoH, rot: false },
        ...(basePhotoW !== basePhotoH ? [{ w: basePhotoH, h: basePhotoW, rot: true }] : []),
      ];

      for (const orient of orientations) {
        for (let c = 1; c <= 14; c++) {
          const r = Math.ceil(requestedTarget / c);
          const availW = paper.widthMm - pageMarginMm * 2 - (c - 1) * gapMm;
          const availH = paper.heightMm - pageMarginMm * 2 - (r - 1) * gapMm;
          if (availW <= 10 || availH <= 10) continue;
          const scale = Math.min(availW / (c * orient.w), availH / (r * orient.h));
          if (scale > bestScale) {
            bestScale = scale;
            bestCols = c;
            bestRows = r;
            bestTileW = Number((orient.w * scale).toFixed(2));
            bestTileH = Number((orient.h * scale).toFixed(2));
            bestRotated = orient.rot;
          }
        }
      }

      tileW = Math.max(10, bestTileW);
      tileH = Math.max(10, bestTileH);
      rotatedTile = bestRotated;
      grid = { cols: bestCols, rows: bestRows, max: bestCols * bestRows };
    }
  }

  const maxCopies = grid.max;
  const placedCopies =
    opts.copies === "fill" ? maxCopies : Math.max(1, Math.min(maxCopies, Math.floor(opts.copies)));

  const gridTotalWMm = grid.cols * tileW + (grid.cols - 1) * gapMm;
  const startXMm =
    packAlignment === "center"
      ? Math.max(pageMarginMm, (paper.widthMm - gridTotalWMm) / 2)
      : packAlignment === "top-right"
      ? Math.max(pageMarginMm, paper.widthMm - pageMarginMm - gridTotalWMm)
      : pageMarginMm;
  const startYMm = pageMarginMm;

  const positions: SheetTilePosition[] = [];
  for (let i = 0; i < placedCopies; i++) {
    let row: number;
    let col: number;
    if (packAlignment === "left-column") {
      col = Math.floor(i / grid.rows);
      row = i % grid.rows;
    } else if (packAlignment === "top-right") {
      row = Math.floor(i / grid.cols);
      col = grid.cols - 1 - (i % grid.cols);
    } else {
      row = Math.floor(i / grid.cols);
      col = i % grid.cols;
    }

    const xMm =
      packAlignment === "top-right"
        ? paper.widthMm - pageMarginMm - (grid.cols - col) * tileW - (grid.cols - 1 - col) * gapMm
        : startXMm + col * (tileW + gapMm);
    const yMm = startYMm + row * (tileH + gapMm);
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

  const maxUsedXMm = positions.reduce((m, p) => Math.max(m, p.xMm + tileW), pageMarginMm);
  const maxUsedYMm = positions.reduce((m, p) => Math.max(m, p.yMm + tileH), pageMarginMm);
  const usedWidthMm = Math.min(paper.widthMm, maxUsedXMm);
  const usedHeightMm = Math.min(paper.heightMm, maxUsedYMm);
  const savedBottomMm = Math.max(0, Math.round(paper.heightMm - usedHeightMm));
  const savedRightMm = Math.max(0, Math.round(paper.widthMm - usedWidthMm));
  const usedArea =
    packAlignment === "left-column"
      ? usedWidthMm * paper.heightMm
      : paper.widthMm * usedHeightMm;
  const totalArea = paper.widthMm * paper.heightMm;
  const savedAreaPct = Math.max(0, Math.min(95, Math.round((1 - usedArea / totalArea) * 100)));

  return {
    paperWidthMm: paper.widthMm,
    paperHeightMm: paper.heightMm,
    paperWidthPx: mmToPixels(paper.widthMm, dpi),
    paperHeightPx: mmToPixels(paper.heightMm, dpi),
    photoWidthMm: tileW,
    photoHeightMm: tileH,
    photoWidthPx: mmToPixels(tileW, dpi),
    photoHeightPx: mmToPixels(tileH, dpi),
    gapMm,
    pageMarginMm,
    cols: grid.cols,
    rows: grid.rows,
    maxCopies,
    placedCopies,
    positions,
    packAlignment,
    rotatedTile,
    wasCompacted,
    usedWidthMm,
    usedHeightMm,
    savedBottomMm,
    savedRightMm,
    savedAreaPct,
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
    // Frame portrait cleanly inside unrotated tile first, then rotate 90 deg onto slot if paper-saver rotation active
    const tileW = layout.photoWidthPx;
    const tileH = layout.photoHeightPx;
    const uprightW = layout.rotatedTile ? tileH : tileW;
    const uprightH = layout.rotatedTile ? tileW : tileH;
    const uprightSurface = createFastCanvas(uprightW, uprightH);
    uprightSurface.ctx.fillStyle = "#FFFFFF";
    uprightSurface.ctx.fillRect(0, 0, uprightW, uprightH);

    const cropRect = computeAutoPassportCropRect(
      decoded.width,
      decoded.height,
      uprightW,
      uprightH,
      options.autoDetectFace !== false ? detectedFaces : []
    );

    uprightSurface.ctx.imageSmoothingEnabled = true;
    uprightSurface.ctx.imageSmoothingQuality = "high";
    uprightSurface.ctx.drawImage(
      decoded.source,
      cropRect.sx,
      cropRect.sy,
      cropRect.sw,
      cropRect.sh,
      0,
      0,
      uprightW,
      uprightH
    );

    const tileSurface = layout.rotatedTile ? createFastCanvas(tileW, tileH) : uprightSurface;
    if (layout.rotatedTile) {
      tileSurface.ctx.save();
      tileSurface.ctx.translate(tileW / 2, tileH / 2);
      tileSurface.ctx.rotate(Math.PI / 2);
      tileSurface.ctx.drawImage(
        uprightSurface.canvas as CanvasImageSource,
        -uprightW / 2,
        -uprightH / 2,
        uprightW,
        uprightH
      );
      tileSurface.ctx.restore();
    }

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

    // Draw subtle reusable blank paper trim guide when packed from one side
    if (layout.packAlignment !== "center" && layout.savedAreaPct >= 18) {
      sCtx.save();
      sCtx.strokeStyle = "#CBD5E1";
      sCtx.lineWidth = Math.max(1.5, Math.round(dpi * 0.008));
      sCtx.setLineDash([Math.round(dpi * 0.04), Math.round(dpi * 0.03)]);
      if (layout.packAlignment === "left-column") {
        const cutX = Math.min(
          layout.paperWidthPx - 4,
          mmToPixels(layout.usedWidthMm + Math.max(2, layout.gapMm), dpi)
        );
        sCtx.beginPath();
        sCtx.moveTo(cutX, 0);
        sCtx.lineTo(cutX, layout.paperHeightPx);
        sCtx.stroke();
      } else {
        const cutY = Math.min(
          layout.paperHeightPx - 4,
          mmToPixels(layout.usedHeightMm + Math.max(2, layout.gapMm), dpi)
        );
        sCtx.beginPath();
        sCtx.moveTo(0, cutY);
        sCtx.lineTo(layout.paperWidthPx, cutY);
        sCtx.stroke();
      }
      sCtx.restore();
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
