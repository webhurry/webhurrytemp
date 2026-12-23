/**
 * Pure TypeScript GIF89a Animated GIF Encoder with adaptive palette quantization,
 * fast Bayer 4x4 ordered dithering (eliminates gradient banding), LZW compression,
 * and Netscape 2.0 infinite looping for smooth LinkedIn feed playback.
 */

export interface GifFrameInput {
  rgba: Uint8ClampedArray;
  delayCs?: number; // Hundredths of a second (e.g., 6 = 60ms = ~16.7 fps)
}

const BAYER_4X4 = [
  [-7, 1, -5, 3],
  [5, -3, 7, -1],
  [-4, 4, -6, 2],
  [8, 0, 6, -2],
];

class ByteWriter {
  private buf: number[] = [];

  writeByte(b: number): void {
    this.buf.push(b & 0xff);
  }

  writeShortLE(v: number): void {
    this.buf.push(v & 0xff, (v >> 8) & 0xff);
  }

  writeAscii(str: string): void {
    for (let i = 0; i < str.length; i++) {
      this.buf.push(str.charCodeAt(i) & 0xff);
    }
  }

  writeBytes(bytes: ArrayLike<number>): void {
    for (let i = 0; i < bytes.length; i++) {
      this.buf.push(bytes[i] & 0xff);
    }
  }

  toUint8Array(): Uint8Array {
    return new Uint8Array(this.buf);
  }
}

/**
 * Build a crisp 256-color RGB palette tuned specifically to the card's pixels
 * using quantized frequency buckets (5-5-5 -> top colors + grayscale ramp + anchors).
 */
function buildAdaptivePalette(sampleRgba: Uint8ClampedArray): Uint8Array {
  // 15-bit histogram (32 x 32 x 32)
  const counts = new Uint32Array(32768);
  const sumR = new Uint32Array(32768);
  const sumG = new Uint32Array(32768);
  const sumB = new Uint32Array(32768);

  const pixelCount = Math.floor(sampleRgba.length / 4);
  const step = Math.max(1, Math.floor(pixelCount / 36000));

  for (let i = 0; i < pixelCount; i += step) {
    const idx = i * 4;
    const r = sampleRgba[idx];
    const g = sampleRgba[idx + 1];
    const b = sampleRgba[idx + 2];
    const bucket = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    counts[bucket]++;
    sumR[bucket] += r;
    sumG[bucket] += g;
    sumB[bucket] += b;
  }

  const active: Array<{ count: number; r: number; g: number; b: number }> = [];
  for (let b = 0; b < 32768; b++) {
    const c = counts[b];
    if (c > 0) {
      active.push({
        count: c,
        r: Math.round(sumR[b] / c),
        g: Math.round(sumG[b] / c),
        b: Math.round(sumB[b] / c),
      });
    }
  }
  active.sort((a, b) => b.count - a.count);

  const palette = new Uint8Array(256 * 3);
  let pIdx = 0;

  // Guarantee pure black, white, and neutral luminance anchors first (16 entries)
  for (let i = 0; i < 16; i++) {
    const v = Math.round((i / 15) * 255);
    palette[pIdx * 3] = v;
    palette[pIdx * 3 + 1] = v;
    palette[pIdx * 3 + 2] = v;
    pIdx++;
  }

  // Pick distinct frequent colors so one dark background gradient never crowds out highlights
  const minDistSq = 18 * 18;
  for (const cand of active) {
    if (pIdx >= 256) break;
    let tooClose = false;
    for (let j = 0; j < pIdx; j++) {
      const dr = cand.r - palette[j * 3];
      const dg = cand.g - palette[j * 3 + 1];
      const db = cand.b - palette[j * 3 + 2];
      if (dr * dr + dg * dg + db * db < minDistSq) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      palette[pIdx * 3] = cand.r;
      palette[pIdx * 3 + 1] = cand.g;
      palette[pIdx * 3 + 2] = cand.b;
      pIdx++;
    }
  }

  // Backfill remaining slots from top active buckets with relaxed distance
  for (const cand of active) {
    if (pIdx >= 256) break;
    let exact = false;
    for (let j = 0; j < pIdx; j++) {
      if (
        Math.abs(cand.r - palette[j * 3]) <= 4 &&
        Math.abs(cand.g - palette[j * 3 + 1]) <= 4 &&
        Math.abs(cand.b - palette[j * 3 + 2]) <= 4
      ) {
        exact = true;
        break;
      }
    }
    if (!exact) {
      palette[pIdx * 3] = cand.r;
      palette[pIdx * 3 + 1] = cand.g;
      palette[pIdx * 3 + 2] = cand.b;
      pIdx++;
    }
  }

  // Fill any unused tail slots with clean 6x6x6 cube colors
  let fallback = 0;
  while (pIdx < 256) {
    palette[pIdx * 3] = ((fallback * 51) % 256) & 0xff;
    palette[pIdx * 3 + 1] = (((fallback >> 2) * 51) % 256) & 0xff;
    palette[pIdx * 3 + 2] = (((fallback >> 4) * 51) % 256) & 0xff;
    pIdx++;
    fallback++;
  }

  return palette;
}

function quantizeFrameWithPalette(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  palette: Uint8Array
): Uint8Array {
  const out = new Uint8Array(width * height);
  // 15-bit LUT cache for instant repeated-color lookups
  const cache = new Int16Array(32768).fill(-1);

  const findNearest = (r: number, g: number, b: number): number => {
    const cr = r < 0 ? 0 : r > 255 ? 255 : r;
    const cg = g < 0 ? 0 : g > 255 ? 255 : g;
    const cb = b < 0 ? 0 : b > 255 ? 255 : b;
    const key = ((cr >> 3) << 10) | ((cg >> 3) << 5) | (cb >> 3);
    const cached = cache[key];
    if (cached !== -1) return cached;

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < 256; i++) {
      const dr = cr - palette[i * 3];
      const dg = cg - palette[i * 3 + 1];
      const db = cb - palette[i * 3 + 2];
      // Weighted perceptual distance
      const dist = dr * dr * 3 + dg * dg * 4 + db * db * 2;
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
        if (dist === 0) break;
      }
    }
    cache[key] = bestIdx;
    return bestIdx;
  };

  for (let y = 0; y < height; y++) {
    const bayerRow = BAYER_4X4[y & 3];
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const pIdx = (rowOff + x) * 4;
      const dither = bayerRow[x & 3];
      out[rowOff + x] = findNearest(
        rgba[pIdx] + dither,
        rgba[pIdx + 1] + dither,
        rgba[pIdx + 2] + dither
      );
    }
  }

  return out;
}

function lzwEncodeIndices(indices: Uint8Array, writer: ByteWriter): void {
  const minCodeSize = 8;
  writer.writeByte(minCodeSize);

  const clearCode = 1 << minCodeSize; // 256
  const eoiCode = clearCode + 1; // 257

  const subBlock: number[] = [];
  let bitAcc = 0;
  let bitCount = 0;

  const flushSubBlock = () => {
    if (subBlock.length === 0) return;
    writer.writeByte(subBlock.length);
    writer.writeBytes(subBlock);
    subBlock.length = 0;
  };

  const emitBits = (code: number, size: number) => {
    bitAcc |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      subBlock.push(bitAcc & 0xff);
      if (subBlock.length === 255) flushSubBlock();
      bitAcc >>= 8;
      bitCount -= 8;
    }
  };

  // Flat hash table for LZW pairs: key = (prefix << 8) | suffix
  const tableSize = 5003;
  const keys = new Int32Array(tableSize);
  const values = new Int16Array(tableSize);

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;

  const resetTable = () => {
    keys.fill(-1);
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  resetTable();
  emitBits(clearCode, codeSize);

  if (indices.length === 0) {
    emitBits(eoiCode, codeSize);
  } else {
    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const k = indices[i];
      const composite = (prefix << 8) | k;
      let slot = ((prefix << 4) ^ k) % tableSize;
      if (slot < 0) slot += tableSize;

      let found = -1;
      while (keys[slot] !== -1) {
        if (keys[slot] === composite) {
          found = values[slot];
          break;
        }
        slot = (slot + 1) % tableSize;
      }

      if (found !== -1) {
        prefix = found;
      } else {
        emitBits(prefix, codeSize);
        if (nextCode < 4096) {
          keys[slot] = composite;
          values[slot] = nextCode;
          if (nextCode === 1 << codeSize && codeSize < 12) {
            codeSize++;
          }
          nextCode++;
        } else {
          emitBits(clearCode, codeSize);
          resetTable();
        }
        prefix = k;
      }
    }
    emitBits(prefix, codeSize);
    emitBits(eoiCode, codeSize);
  }

  if (bitCount > 0) {
    subBlock.push(bitAcc & 0xff);
  }
  flushSubBlock();
  writer.writeByte(0); // Block terminator
}

export async function encodeAnimatedGif(
  frames: GifFrameInput[],
  width: number,
  height: number,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  if (frames.length === 0) {
    throw new Error("At least one frame is required to encode an animated GIF.");
  }

  const writer = new ByteWriter();
  const globalPalette = buildAdaptivePalette(frames[0].rgba);

  // Header
  writer.writeAscii("GIF89a");

  // Logical Screen Descriptor
  writer.writeShortLE(width);
  writer.writeShortLE(height);
  writer.writeByte(0xf7); // Global color table flag + 8-bit color resolution + 256 colors (2^(7+1))
  writer.writeByte(0); // Background color index
  writer.writeByte(0); // Pixel aspect ratio

  // Global Color Table (256 * 3 bytes)
  writer.writeBytes(globalPalette);

  // Netscape 2.0 Application Extension (Infinite Loop)
  writer.writeByte(0x21);
  writer.writeByte(0xff);
  writer.writeByte(0x0b);
  writer.writeAscii("NETSCAPE2.0");
  writer.writeByte(0x03);
  writer.writeByte(0x01);
  writer.writeShortLE(0); // 0 = loop forever
  writer.writeByte(0x00);

  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    const delayCs = Math.max(2, Math.round(frame.delayCs ?? 6));

    // Graphic Control Extension
    writer.writeByte(0x21);
    writer.writeByte(0xf9);
    writer.writeByte(0x04);
    writer.writeByte(0x04); // Disposal method 1 (do not dispose)
    writer.writeShortLE(delayCs);
    writer.writeByte(0x00); // Transparent index (unused)
    writer.writeByte(0x00);

    // Image Descriptor
    writer.writeByte(0x2c);
    writer.writeShortLE(0);
    writer.writeShortLE(0);
    writer.writeShortLE(width);
    writer.writeShortLE(height);
    writer.writeByte(0x00); // Use global color table

    const indices = quantizeFrameWithPalette(frame.rgba, width, height, globalPalette);
    lzwEncodeIndices(indices, writer);

    onProgress?.(Math.round(((i + 1) / frames.length) * 100));

    // Yield periodically to keep browser UI responsive while encoding
    if (i % 4 === 3) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  // GIF Trailer
  writer.writeByte(0x3b);

  const bytes = writer.toUint8Array();
  return new Blob([new Uint8Array(bytes)], { type: "image/gif" });
}
