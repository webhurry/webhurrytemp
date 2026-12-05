export interface DetectedFaceBox {
  originX: number;
  originY: number;
  width: number;
  height: number;
  score: number;
}

export interface AutoCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  usedFaceDetection: boolean;
}

interface VisionModule {
  FilesetResolver: typeof import("@mediapipe/tasks-vision").FilesetResolver;
  FaceDetector: typeof import("@mediapipe/tasks-vision").FaceDetector;
  ImageSegmenter: typeof import("@mediapipe/tasks-vision").ImageSegmenter;
}

let visionFilesetPromise: Promise<Awaited<ReturnType<VisionModule["FilesetResolver"]["forVisionTasks"]>>> | null = null;
let faceDetectorPromise: Promise<import("@mediapipe/tasks-vision").FaceDetector> | null = null;
let selfieSegmenterPromise: Promise<import("@mediapipe/tasks-vision").ImageSegmenter> | null = null;

async function getVisionFileset() {
  if (!visionFilesetPromise) {
    visionFilesetPromise = (async () => {
      const mp = await import("@mediapipe/tasks-vision");
      return mp.FilesetResolver.forVisionTasks("/mediapipe/wasm");
    })();
  }
  return visionFilesetPromise;
}

async function getFaceDetector() {
  if (!faceDetectorPromise) {
    faceDetectorPromise = (async () => {
      const mp = await import("@mediapipe/tasks-vision");
      const fileset = await getVisionFileset();
      return mp.FaceDetector.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: "/mediapipe/models/blaze_face_short_range.tflite",
          delegate: "CPU",
        },
        runningMode: "IMAGE",
        minDetectionConfidence: 0.45,
      });
    })();
  }
  return faceDetectorPromise;
}

async function getSelfieSegmenter() {
  if (!selfieSegmenterPromise) {
    selfieSegmenterPromise = (async () => {
      const mp = await import("@mediapipe/tasks-vision");
      const fileset = await getVisionFileset();
      return mp.ImageSegmenter.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: "/mediapipe/models/selfie_segmenter.tflite",
          delegate: "CPU",
        },
        runningMode: "IMAGE",
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      });
    })();
  }
  return selfieSegmenterPromise;
}

function drawResizedInputCanvas(
  source: HTMLCanvasElement,
  maxSide = 768
): { canvas: HTMLCanvasElement; scaleX: number; scaleY: number } {
  const w = source.width;
  const h = source.height;
  const ratio = Math.min(1, maxSide / Math.max(w, h));
  const dw = Math.max(1, Math.round(w * ratio));
  const dh = Math.max(1, Math.round(h * ratio));
  const canvas = document.createElement("canvas");
  canvas.width = dw;
  canvas.height = dh;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.drawImage(source, 0, 0, dw, dh);
  }
  return { canvas, scaleX: w / dw, scaleY: h / dh };
}

/**
 * Detects faces in an HTMLCanvasElement using local MediaPipe BlazeFace WASM+TFLite.
 * Returns empty array gracefully in non-browser/test environments.
 */
export async function detectFacesInCanvas(
  canvas: HTMLCanvasElement
): Promise<DetectedFaceBox[]> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return [];
  }
  try {
    const detector = await getFaceDetector();
    const { canvas: workCanvas, scaleX, scaleY } = drawResizedInputCanvas(canvas, 640);
    const result = detector.detect(workCanvas);
    const boxes: DetectedFaceBox[] = [];

    for (const det of result.detections ?? []) {
      const bb = det.boundingBox;
      if (!bb) continue;
      boxes.push({
        originX: Math.max(0, Math.round(bb.originX * scaleX)),
        originY: Math.max(0, Math.round(bb.originY * scaleY)),
        width: Math.max(1, Math.round(bb.width * scaleX)),
        height: Math.max(1, Math.round(bb.height * scaleY)),
        score: det.categories?.[0]?.score ?? 0.5,
      });
    }

    return boxes.sort((a, b) => b.width * b.height - a.width * a.height);
  } catch {
    return [];
  }
}

/**
 * Computes optimal portrait/passport crop rectangle framing head & shoulders
 * cleanly when faces are detected, or falls back cleanly to cover-center crop.
 */
export function computeAutoPassportCropRect(
  srcWidth: number,
  srcHeight: number,
  targetWidthPx: number,
  targetHeightPx: number,
  faces: DetectedFaceBox[]
): AutoCropRect {
  const dstRatio = Math.max(0.1, targetWidthPx / Math.max(1, targetHeightPx));
  const srcRatio = srcWidth / Math.max(1, srcHeight);

  const fallbackCenter = (): AutoCropRect => {
    let sx = 0;
    let sy = 0;
    let sw = srcWidth;
    let sh = srcHeight;
    if (srcRatio > dstRatio) {
      sw = Math.round(srcHeight * dstRatio);
      sx = Math.round((srcWidth - sw) / 2);
    } else {
      sh = Math.round(srcWidth / dstRatio);
      sy = Math.round((srcHeight - sh) / 2);
    }
    return { sx, sy, sw, sh, usedFaceDetection: false };
  };

  if (!faces || faces.length === 0) {
    return fallbackCenter();
  }

  const face = faces[0];
  // Passport standard framing: crown + headroom above face (~0.48 * faceH) + torso below chin (~0.68 * faceH)
  let cropH = Math.round(face.height * 2.18);
  cropH = Math.max(Math.round(face.height * 1.45), Math.min(srcHeight, cropH));
  let cropW = Math.round(cropH * dstRatio);

  if (cropW > srcWidth) {
    cropW = srcWidth;
    cropH = Math.min(srcHeight, Math.round(cropW / dstRatio));
  }
  if (cropH > srcHeight) {
    cropH = srcHeight;
    cropW = Math.min(srcWidth, Math.round(cropH * dstRatio));
  }

  const faceCenterX = face.originX + face.width * 0.5;
  const desiredTopY = face.originY - face.height * 0.52;

  const sx = Math.max(0, Math.min(srcWidth - cropW, Math.round(faceCenterX - cropW * 0.5)));
  const sy = Math.max(0, Math.min(srcHeight - cropH, Math.round(desiredTopY)));

  return {
    sx,
    sy,
    sw: Math.max(1, cropW),
    sh: Math.max(1, cropH),
    usedFaceDetection: true,
  };
}

/**
 * Runs local MediaPipe Selfie Segmenter returning a full-resolution soft alpha mask [0..255].
 */
export async function segmentPortraitMaskLocal(
  canvas: HTMLCanvasElement,
  faces: DetectedFaceBox[] = []
): Promise<Uint8Array | null> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return null;
  }
  try {
    const segmenter = await getSelfieSegmenter();
    const { canvas: workCanvas } = drawResizedInputCanvas(canvas, 512);
    const result = segmenter.segment(workCanvas);
    const masks = result.confidenceMasks ?? [];
    if (masks.length === 0) {
      result.close();
      return null;
    }

    const mask = masks.length >= 2 ? masks[1] : masks[0];
    const mw = mask.width;
    const mh = mask.height;
    const raw = mask.getAsFloat32Array();

    // Auto-verify polarity using corners vs face/center so mask can never invert
    const cornerAvg =
      (raw[0] +
        raw[mw - 1] +
        raw[(mh - 1) * mw] +
        raw[mh * mw - 1]) /
      4;
    let targetSampleAvg = raw[Math.floor(mh / 2) * mw + Math.floor(mw / 2)];
    if (faces.length > 0) {
      const f = faces[0];
      const fx = Math.min(
        mw - 1,
        Math.max(0, Math.round(((f.originX + f.width * 0.5) / canvas.width) * mw))
      );
      const fy = Math.min(
        mh - 1,
        Math.max(0, Math.round(((f.originY + f.height * 0.5) / canvas.height) * mh))
      );
      targetSampleAvg = raw[fy * mw + fx];
    }
    const invert = cornerAvg > targetSampleAvg;

    // Render small mask onto an ImageData canvas, then bilinearly resize to full resolution
    const smallCanvas = document.createElement("canvas");
    smallCanvas.width = mw;
    smallCanvas.height = mh;
    const sCtx = smallCanvas.getContext("2d");
    if (!sCtx) {
      result.close();
      return null;
    }
    const smallImg = sCtx.createImageData(mw, mh);
    for (let i = 0; i < mw * mh; i++) {
      const prob = invert ? 1 - raw[i] : raw[i];
      // S-curve boost on probabilities for crisp hair/edges without translucent body wash
      const boosted = prob <= 0.15 ? 0 : prob >= 0.72 ? 1 : (prob - 0.15) / (0.72 - 0.15);
      const a = Math.max(0, Math.min(255, Math.round(boosted * 255)));
      const p = i * 4;
      smallImg.data[p] = 255;
      smallImg.data[p + 1] = 255;
      smallImg.data[p + 2] = 255;
      smallImg.data[p + 3] = a;
    }
    sCtx.putImageData(smallImg, 0, 0);
    result.close();

    const fullCanvas = document.createElement("canvas");
    fullCanvas.width = canvas.width;
    fullCanvas.height = canvas.height;
    const fCtx = fullCanvas.getContext("2d");
    if (!fCtx) return null;
    fCtx.imageSmoothingEnabled = true;
    fCtx.imageSmoothingQuality = "high";
    fCtx.drawImage(smallCanvas, 0, 0, canvas.width, canvas.height);

    const fullData = fCtx.getImageData(0, 0, canvas.width, canvas.height).data;
    const alpha = new Uint8Array(canvas.width * canvas.height);
    for (let i = 0; i < alpha.length; i++) {
      alpha[i] = fullData[i * 4 + 3];
    }
    return alpha;
  } catch {
    return null;
  }
}

/**
 * Runs neural IS-Net segmentation via @imgly/background-removal with bounded timeout.
 */
export async function segmentForegroundWithImgly(
  blob: Blob,
  timeoutMs = 60000,
  onProgress?: (pct: number, stageLabel?: string) => void
): Promise<Blob | null> {
  if (typeof window === "undefined") return null;

  try {
    const { removeBackground } = await import("@imgly/background-removal");
    const task = removeBackground(blob, {
      model: "isnet_quint8",
      output: { format: "image/png", quality: 1 },
      progress: (key, current, total) => {
        if (onProgress && total > 0) {
          const pct = Math.min(95, Math.round((current / total) * 90));
          const label = key.includes("fetch")
            ? `Downloading HD AI model (${pct}%)...`
            : `Running HD neural cutout (${pct}%)...`;
          onProgress(pct, label);
        }
      },
    });

    const timeout = new Promise<null>((resolve) => {
      window.setTimeout(() => resolve(null), timeoutMs);
    });

    return await Promise.race([task, timeout]);
  } catch {
    return null;
  }
}

/**
 * Protects detected face ellipses against accidental background eraser bites.
 */
export function applyFaceProtectionToAlpha(
  alpha: Uint8Array,
  width: number,
  height: number,
  faces: DetectedFaceBox[]
): void {
  if (!faces || faces.length === 0) return;

  for (const face of faces) {
    const cx = face.originX + face.width * 0.5;
    const cy = face.originY + face.height * 0.48;
    const rx = Math.max(8, face.width * 0.43);
    const ry = Math.max(10, face.height * 0.54);

    const minX = Math.max(0, Math.floor(cx - rx));
    const maxX = Math.min(width - 1, Math.ceil(cx + rx));
    const minY = Math.max(0, Math.floor(cy - ry));
    const maxY = Math.min(height - 1, Math.ceil(cy + ry));

    for (let y = minY; y <= maxY; y++) {
      const ny = (y - cy) / ry;
      for (let x = minX; x <= maxX; x++) {
        const nx = (x - cx) / rx;
        const d2 = nx * nx + ny * ny;
        if (d2 <= 1.0) {
          // 100% solid alpha inside inner 78% of face oval; soft feather near jawline/ears
          const minFloor = d2 <= 0.62 ? 255 : Math.round(255 * Math.max(0, (1 - d2) / 0.38));
          const idx = y * width + x;
          if (alpha[idx] < minFloor) {
            alpha[idx] = minFloor;
          }
        }
      }
    }
  }
}
