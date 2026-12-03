"use client";

import { prewarmPdfJsWorker } from "@/lib/processors/pdf-render";
import { prewarmPdfWorker } from "@/lib/workers/run-pdf-worker";

let didSchedulePrewarm = false;

/**
 * Quietly warms up PDF Web Workers on hover/idle so tool actions execute immediately.
 */
export function prewarmToolEngines(category?: string): void {
  if (typeof window === "undefined") return;
  if (category === "image") return;
  if (didSchedulePrewarm) return;
  didSchedulePrewarm = true;

  const warm = () => {
    prewarmPdfWorker();
    prewarmPdfJsWorker();
  };

  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(warm, { timeout: 600 });
  } else {
    globalThis.setTimeout(warm, 80);
  }
}
