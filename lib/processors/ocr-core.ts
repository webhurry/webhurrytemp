export type OcrLanguage = "eng" | "hin" | "hin+eng";

export interface OcrResult {
  text: string;
  confidence: number;
}

export async function runOcrOnImageSource(
  source: File | Blob | string,
  language: OcrLanguage,
  onProgress?: (statusText: string, percent: number) => void
): Promise<OcrResult> {
  const { createWorker } = await import("tesseract.js");

  const worker = await createWorker(language, 1, {
    logger: (m) => {
      if (typeof m.progress === "number") {
        onProgress?.(m.status || "Running OCR...", Math.round(m.progress * 100));
      }
    },
  });

  try {
    const result = await worker.recognize(source);
    return {
      text: result.data.text.trim(),
      confidence: Math.round(result.data.confidence ?? 0),
    };
  } finally {
    await worker.terminate();
  }
}

/**
 * Reuses a single initialized Tesseract WASM worker across all pages in a PDF
 * so language packs and WASM runtime only initialize once instead of per page.
 */
export async function runOcrBatchOnImages(
  sources: Array<{ pageNumber: number; blob: Blob }>,
  language: OcrLanguage,
  onProgress?: (statusText: string, percent: number) => void
): Promise<{ pages: Array<{ pageNumber: number; text: string }>; avgConfidence: number }> {
  if (sources.length === 0) return { pages: [], avgConfidence: 0 };

  const { createWorker } = await import("tesseract.js");
  let currentIndex = 0;

  const worker = await createWorker(language, 1, {
    logger: (m) => {
      if (typeof m.progress === "number") {
        const overall = Math.round(((currentIndex + m.progress) / sources.length) * 100);
        onProgress?.(
          `OCR page ${Math.min(sources.length, currentIndex + 1)} of ${sources.length}...`,
          Math.min(99, overall)
        );
      }
    },
  });

  try {
    const pages: Array<{ pageNumber: number; text: string }> = [];
    let confSum = 0;

    for (let i = 0; i < sources.length; i++) {
      currentIndex = i;
      const item = sources[i];
      onProgress?.(
        `OCR scanning page ${item.pageNumber} of ${sources.length}...`,
        Math.round((i / sources.length) * 100)
      );
      const res = await worker.recognize(item.blob);
      confSum += res.data.confidence ?? 0;
      pages.push({
        pageNumber: item.pageNumber,
        text: res.data.text.trim(),
      });
    }

    onProgress?.("OCR complete", 100);
    return {
      pages,
      avgConfidence: Math.round(confSum / sources.length),
    };
  } finally {
    await worker.terminate();
  }
}
