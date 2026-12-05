import { PDFDocument } from "@cantoo/pdf-lib";
import {
  addPageNumbersToPdf,
  addWatermarkToPdf,
  cropPdfPages,
  deletePdfPages,
  duplicatePdfPages,
  extractPdfPages,
  flattenPdfForm,
  mergePdfs,
  protectPdf,
  reorderPdfPages,
  repairPdfBestEffort,
  resizePdfPages,
  rotatePdf,
  splitPdf,
  unlockPdf,
} from "@/lib/processors/pdf-core";

export type PdfWorkerJob =
  | { type: "merge"; buffers: ArrayBuffer[]; rotations?: number[] }
  | { type: "structural-compress"; buffer: ArrayBuffer }
  | { type: "structural-repair"; buffer: ArrayBuffer }
  | { type: "rotate"; buffer: ArrayBuffer; rotations: Record<number, number> | number }
  | { type: "reorder"; buffer: ArrayBuffer; newOrderIndices: number[] }
  | { type: "delete"; buffer: ArrayBuffer; indicesToDelete: number[] }
  | { type: "duplicate"; buffer: ArrayBuffer; pageIndices: number[]; copies: number; placement: "inline" | "end" }
  | { type: "crop"; buffer: ArrayBuffer; marginsPercent: { top: number; right: number; bottom: number; left: number }; pageIndices?: number[] }
  | { type: "resize"; buffer: ArrayBuffer; targetSize: "A4" | "Letter" | "Legal" | "A3" | "A5"; orientation: "portrait" | "landscape" }
  | {
      type: "page-numbers";
      buffer: ArrayBuffer;
      options: {
        position: "bottom-center" | "bottom-right" | "bottom-left" | "top-center" | "top-right";
        format: "number" | "page-n" | "page-n-of-total";
        startFromPage: number;
        startNumber: number;
        fontSize: number;
        margin: number;
      };
    }
  | {
      type: "watermark";
      buffer: ArrayBuffer;
      options: {
        type: "text" | "image";
        text?: string;
        imageBytes?: ArrayBuffer;
        imageMime?: "image/png" | "image/jpeg";
        opacity: number;
        rotationDeg: number;
        fontSize: number;
        tiled?: boolean;
      };
    }
  | { type: "flatten"; buffer: ArrayBuffer }
  | {
      type: "protect";
      buffer: ArrayBuffer;
      options: {
        userPassword: string;
        ownerPassword?: string;
        allowPrinting?: boolean;
        allowCopying?: boolean;
        allowModifying?: boolean;
      };
    }
  | { type: "unlock"; buffer: ArrayBuffer; password: string }
  | { type: "split"; buffer: ArrayBuffer; options: { mode: "ranges" | "interval" | "every"; ranges?: string; interval?: number } }
  | { type: "extract"; buffer: ArrayBuffer; indicesToKeep: number[]; separate: boolean };

export type PdfWorkerRequest = PdfWorkerJob & { id: string };

export type PdfWorkerResponse =
  | {
      id: string;
      ok: true;
      bytes?: ArrayBuffer;
      pageCount?: number;
      flattenedFieldCount?: number;
      multiBytes?: Array<{ nameSuffix: string; bytes: ArrayBuffer; pageCount: number }>;
    }
  | { id: string; ok: false; error: string };

function toTransferable(u8: Uint8Array): ArrayBuffer {
  return u8.slice().buffer;
}

self.addEventListener("message", async (event: MessageEvent<PdfWorkerRequest>) => {
  const msg = event.data;
  const post = self as unknown as Worker;

  try {
    if (msg.type === "merge") {
      const uint8s = msg.buffers.map((ab) => new Uint8Array(ab));
      const { bytes, pageCount } = await mergePdfs(uint8s, msg.rotations);
      const outBuf = toTransferable(bytes);
      post.postMessage({ id: msg.id, ok: true, bytes: outBuf, pageCount } satisfies PdfWorkerResponse, [outBuf]);
      return;
    }

    if (msg.type === "structural-compress") {
      const src = await PDFDocument.load(new Uint8Array(msg.buffer));
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, src.getPageIndices());
      for (const p of pages) out.addPage(p);
      const bytes = await out.save({ useObjectStreams: true });
      const outBuf = toTransferable(bytes);
      post.postMessage(
        { id: msg.id, ok: true, bytes: outBuf, pageCount: out.getPageCount() } satisfies PdfWorkerResponse,
        [outBuf]
      );
      return;
    }

    if (msg.type === "structural-repair") {
      const res = await repairPdfBestEffort(new Uint8Array(msg.buffer));
      const outBuf = toTransferable(res.bytes);
      post.postMessage({ id: msg.id, ok: true, bytes: outBuf, pageCount: res.pageCount } satisfies PdfWorkerResponse, [outBuf]);
      return;
    }

    if (msg.type === "rotate") {
      const outBuf = toTransferable(await rotatePdf(new Uint8Array(msg.buffer), msg.rotations));
      post.postMessage({ id: msg.id, ok: true, bytes: outBuf } satisfies PdfWorkerResponse, [outBuf]);
      return;
    }

    if (msg.type === "reorder") {
      const outBuf = toTransferable(await reorderPdfPages(new Uint8Array(msg.buffer), msg.newOrderIndices));
      post.postMessage({ id: msg.id, ok: true, bytes: outBuf } satisfies PdfWorkerResponse, [outBuf]);
      return;
    }

    if (msg.type === "delete") {
      const outBuf = toTransferable(await deletePdfPages(new Uint8Array(msg.buffer), msg.indicesToDelete));
      post.postMessage({ id: msg.id, ok: true, bytes: outBuf } satisfies PdfWorkerResponse, [outBuf]);
      return;
    }

    if (msg.type === "duplicate") {
      const outBuf = toTransferable(
        await duplicatePdfPages(new Uint8Array(msg.buffer), msg.pageIndices, msg.copies, msg.placement)
      );
      post.postMessage({ id: msg.id, ok: true, bytes: outBuf } satisfies PdfWorkerResponse, [outBuf]);
      return;
    }

    if (msg.type === "crop") {
      const outBuf = toTransferable(
        await cropPdfPages(new Uint8Array(msg.buffer), msg.marginsPercent, msg.pageIndices)
      );
      post.postMessage({ id: msg.id, ok: true, bytes: outBuf } satisfies PdfWorkerResponse, [outBuf]);
      return;
    }

    if (msg.type === "resize") {
      const outBuf = toTransferable(
        await resizePdfPages(new Uint8Array(msg.buffer), msg.targetSize, msg.orientation)
      );
      post.postMessage({ id: msg.id, ok: true, bytes: outBuf } satisfies PdfWorkerResponse, [outBuf]);
      return;
    }

    if (msg.type === "page-numbers") {
      const outBuf = toTransferable(await addPageNumbersToPdf(new Uint8Array(msg.buffer), msg.options));
      post.postMessage({ id: msg.id, ok: true, bytes: outBuf } satisfies PdfWorkerResponse, [outBuf]);
      return;
    }

    if (msg.type === "watermark") {
      const outBuf = toTransferable(
        await addWatermarkToPdf(new Uint8Array(msg.buffer), {
          ...msg.options,
          imageBytes: msg.options.imageBytes ? new Uint8Array(msg.options.imageBytes) : undefined,
        })
      );
      post.postMessage({ id: msg.id, ok: true, bytes: outBuf } satisfies PdfWorkerResponse, [outBuf]);
      return;
    }

    if (msg.type === "flatten") {
      const res = await flattenPdfForm(new Uint8Array(msg.buffer));
      const outBuf = toTransferable(res.bytes);
      post.postMessage(
        { id: msg.id, ok: true, bytes: outBuf, flattenedFieldCount: res.flattenedFieldCount } satisfies PdfWorkerResponse,
        [outBuf]
      );
      return;
    }

    if (msg.type === "protect") {
      const outBuf = toTransferable(await protectPdf(new Uint8Array(msg.buffer), msg.options));
      post.postMessage({ id: msg.id, ok: true, bytes: outBuf } satisfies PdfWorkerResponse, [outBuf]);
      return;
    }

    if (msg.type === "unlock") {
      const outBuf = toTransferable(await unlockPdf(new Uint8Array(msg.buffer), msg.password));
      post.postMessage({ id: msg.id, ok: true, bytes: outBuf } satisfies PdfWorkerResponse, [outBuf]);
      return;
    }

    if (msg.type === "split") {
      const parts = await splitPdf(new Uint8Array(msg.buffer), msg.options);
      const multiBytes = parts.map((p) => ({
        nameSuffix: p.nameSuffix,
        bytes: toTransferable(p.bytes),
        pageCount: p.pageCount,
      }));
      post.postMessage(
        { id: msg.id, ok: true, multiBytes } satisfies PdfWorkerResponse,
        multiBytes.map((m) => m.bytes)
      );
      return;
    }

    if (msg.type === "extract") {
      const outputs = await extractPdfPages(new Uint8Array(msg.buffer), msg.indicesToKeep, msg.separate);
      const multiBytes = outputs.map((bytes, idx) => ({
        nameSuffix: `part-${idx + 1}`,
        bytes: toTransferable(bytes),
        pageCount: msg.separate ? 1 : msg.indicesToKeep.length,
      }));
      post.postMessage(
        { id: msg.id, ok: true, multiBytes } satisfies PdfWorkerResponse,
        multiBytes.map((m) => m.bytes)
      );
    }
  } catch (err) {
    post.postMessage({
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    } satisfies PdfWorkerResponse);
  }
});
