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
import { PDFDocument } from "@cantoo/pdf-lib";
import type { PdfWorkerJob, PdfWorkerResponse } from "./pdf.worker";

export interface PdfWorkerJobResult {
  bytes?: Uint8Array;
  pageCount?: number;
  flattenedFieldCount?: number;
  multiBytes?: Array<{ nameSuffix: string; bytes: Uint8Array; pageCount: number }>;
}

interface PendingRequest {
  resolve: (value: PdfWorkerJobResult) => void;
  reject: (reason?: unknown) => void;
}

let sharedWorker: Worker | null = null;
const pendingJobs = new Map<string, PendingRequest>();

function resetSharedWorker(error?: Error) {
  if (sharedWorker) {
    sharedWorker.terminate();
    sharedWorker = null;
  }
  if (error) {
    for (const [, pending] of pendingJobs) {
      pending.reject(error);
    }
    pendingJobs.clear();
  }
}

function getOrCreateWorker(): Worker | null {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return null;
  }
  if (sharedWorker) return sharedWorker;

  const worker = new Worker(new URL("./pdf.worker.ts", import.meta.url));
  worker.onmessage = (e: MessageEvent<PdfWorkerResponse>) => {
    const pending = pendingJobs.get(e.data.id);
    if (!pending) return;
    pendingJobs.delete(e.data.id);

    if (e.data.ok) {
      pending.resolve({
        bytes: e.data.bytes ? new Uint8Array(e.data.bytes) : undefined,
        pageCount: e.data.pageCount,
        flattenedFieldCount: e.data.flattenedFieldCount,
        multiBytes: e.data.multiBytes?.map((m) => ({
          nameSuffix: m.nameSuffix,
          bytes: new Uint8Array(m.bytes),
          pageCount: m.pageCount,
        })),
      });
    } else {
      pending.reject(new Error(e.data.error));
    }
  };

  worker.onerror = () => {
    resetSharedWorker(new Error("Background PDF processor encountered an error."));
  };

  sharedWorker = worker;
  return worker;
}

/**
 * Warms up the reusable PDF Web Worker in the background so first PDF actions feel instant.
 */
export function prewarmPdfWorker(): void {
  try {
    getOrCreateWorker();
  } catch {
    // Fallback remains seamless on main thread if Worker init is blocked.
  }
}

async function runJobOnMainThread(job: PdfWorkerJob): Promise<PdfWorkerJobResult> {
  switch (job.type) {
    case "merge":
      return mergePdfs(
        job.buffers.map((b) => new Uint8Array(b)),
        job.rotations
      );
    case "structural-compress": {
      const src = await PDFDocument.load(new Uint8Array(job.buffer));
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, src.getPageIndices());
      for (const p of pages) out.addPage(p);
      return { bytes: await out.save({ useObjectStreams: true }), pageCount: out.getPageCount() };
    }
    case "structural-repair":
      return repairPdfBestEffort(new Uint8Array(job.buffer));
    case "rotate":
      return { bytes: await rotatePdf(new Uint8Array(job.buffer), job.rotations) };
    case "reorder":
      return { bytes: await reorderPdfPages(new Uint8Array(job.buffer), job.newOrderIndices) };
    case "delete":
      return { bytes: await deletePdfPages(new Uint8Array(job.buffer), job.indicesToDelete) };
    case "duplicate":
      return {
        bytes: await duplicatePdfPages(new Uint8Array(job.buffer), job.pageIndices, job.copies, job.placement),
      };
    case "crop":
      return { bytes: await cropPdfPages(new Uint8Array(job.buffer), job.marginsPercent, job.pageIndices) };
    case "resize":
      return { bytes: await resizePdfPages(new Uint8Array(job.buffer), job.targetSize, job.orientation) };
    case "page-numbers":
      return { bytes: await addPageNumbersToPdf(new Uint8Array(job.buffer), job.options) };
    case "watermark":
      return {
        bytes: await addWatermarkToPdf(new Uint8Array(job.buffer), {
          ...job.options,
          imageBytes: job.options.imageBytes ? new Uint8Array(job.options.imageBytes) : undefined,
        }),
      };
    case "flatten":
      return flattenPdfForm(new Uint8Array(job.buffer));
    case "protect":
      return { bytes: await protectPdf(new Uint8Array(job.buffer), job.options) };
    case "unlock":
      return { bytes: await unlockPdf(new Uint8Array(job.buffer), job.password) };
    case "split":
      return { multiBytes: await splitPdf(new Uint8Array(job.buffer), job.options) };
    case "extract": {
      const outs = await extractPdfPages(new Uint8Array(job.buffer), job.indicesToKeep, job.separate);
      return {
        multiBytes: outs.map((bytes, idx) => ({
          nameSuffix: `part-${idx + 1}`,
          bytes,
          pageCount: job.separate ? 1 : job.indicesToKeep.length,
        })),
      };
    }
  }
}

export async function runPdfWorkerJob(job: PdfWorkerJob): Promise<PdfWorkerJobResult> {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return runJobOnMainThread(job);
  }

  let worker: Worker | null = null;
  try {
    worker = getOrCreateWorker();
  } catch {
    worker = null;
  }

  if (!worker) {
    return runJobOnMainThread(job);
  }

  return new Promise((resolve, reject) => {
    const id = `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    pendingJobs.set(id, { resolve, reject });

    try {
      const transferables: Transferable[] = [];
      if ("buffers" in job) {
        for (const buf of job.buffers) transferables.push(buf);
      } else {
        transferables.push(job.buffer);
        if (job.type === "watermark" && job.options.imageBytes) {
          transferables.push(job.options.imageBytes);
        }
      }
      worker!.postMessage({ ...job, id }, transferables);
    } catch {
      pendingJobs.delete(id);
      resetSharedWorker();
      void runJobOnMainThread(job).then(resolve, reject);
    }
  });
}

export async function mergePdfsInWorker(
  buffers: Uint8Array[],
  rotations?: number[]
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const res = await runPdfWorkerJob({
    type: "merge",
    buffers: buffers.map((b) => b.slice().buffer),
    rotations,
  });
  return {
    bytes: res.bytes ?? new Uint8Array(0),
    pageCount: res.pageCount ?? 0,
  };
}
