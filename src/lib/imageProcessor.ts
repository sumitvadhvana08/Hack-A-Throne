import type { AspectFormat, BackdropStyle, CraftCategory } from "../types/index.ts";

export interface EnhanceOptions {
  backdrop: BackdropStyle | "original";
  format: AspectFormat;
  category: CraftCategory;
  outputSize?: number;
  brightnessOffset?: number; // -40 .. +40
  contrastOffset?: number; // -30 .. +40
  saturationOffset?: number; // -40 .. +40
  sharpnessOffset?: number; // 0 .. 40
  rotationDeg?: number; // 0 | 90 | 180 | 270
  cropZoom?: number; // 1 .. 2.4
  removeBackground?: boolean;
}

export interface CameraTelemetry {
  brightness: number;
  sharpness: number;
  centeringOk: boolean;
  hintKey: "guidanceReady" | "guidanceMoreLight" | "guidanceHoldSteady" | "guidanceCenter";
}

const BACKDROP_RGB: Record<BackdropStyle, [number, number, number]> = {
  white: [255, 255, 255],
  stone: [238, 240, 243],
  linen: [244, 240, 234],
  ice: [234, 243, 255],
};

function getDimensions(format: AspectFormat, base: number): { width: number; height: number } {
  if (format === "4:3") return { width: base, height: Math.round((base * 3) / 4) };
  if (format === "4:5") return { width: Math.round((base * 4) / 5), height: base };
  return { width: base, height: base };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image for enhancement."));
    img.src = src;
  });
}

export async function enhanceProductImage(
  sourceUrl: string,
  options: EnhanceOptions
): Promise<string> {
  const img = await loadImage(sourceUrl);
  const { width, height } = getDimensions(options.format, options.outputSize || 900);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable on this device.");

  const useOriginalBackdrop = options.backdrop === "original";
  const [bgR, bgG, bgB] = useOriginalBackdrop
    ? [255, 255, 255]
    : BACKDROP_RGB[options.backdrop as BackdropStyle] || BACKDROP_RGB.white;
  ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
  ctx.fillRect(0, 0, width, height);

  // Normalize rotation to multiples of 90 degrees
  const rawRot = Math.round((options.rotationDeg || 0) / 90) * 90;
  const rotNorm = ((rawRot % 360) + 360) % 360;
  const rotated90 = rotNorm === 90 || rotNorm === 270;
  const effW = rotated90 ? img.height : img.width;
  const effH = rotated90 ? img.width : img.height;

  const zoom = Math.max(1, Math.min(2.4, options.cropZoom || 1));
  const srcRatio = effW / effH;
  const dstRatio = width / height;
  const padScale = options.removeBackground !== false && !useOriginalBackdrop ? 0.9 : 1;

  let drawW = width * padScale * zoom;
  let drawH = height * padScale * zoom;
  if (zoom > 1) {
    if (srcRatio > dstRatio) {
      drawH = height * zoom;
      drawW = drawH * srcRatio;
    } else {
      drawW = width * zoom;
      drawH = drawW / srcRatio;
    }
  } else {
    if (srcRatio > dstRatio) {
      drawH = drawW / srcRatio;
    } else {
      drawW = drawH * srcRatio;
    }
  }

  const offsetX = (width - drawW) / 2;
  const offsetY = (height - drawH) / 2;

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate((rotNorm * Math.PI) / 180);
  if (rotated90) {
    ctx.drawImage(img, -drawH / 2, -drawW / 2, drawH, drawW);
  } else {
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  }
  ctx.restore();

  const imageData = ctx.getImageData(0, 0, width, height);
  const d = imageData.data;

  // Sample border reference color & average scene luminance
  let brSum = 0;
  let bgSum = 0;
  let bbSum = 0;
  let bCount = 0;
  let lumSum = 0;
  let lumSamples = 0;
  const sampleStep = Math.max(4, Math.floor(width / 44));

  const x0 = Math.max(0, Math.floor(offsetX + 2));
  const x1 = Math.min(width - 1, Math.floor(offsetX + drawW - 2));
  const y0 = Math.max(0, Math.floor(offsetY + 2));
  const y1 = Math.min(height - 1, Math.floor(offsetY + drawH - 2));

  for (let y = y0; y < y1; y += sampleStep) {
    for (let x = x0; x < x1; x += sampleStep) {
      const idx = (y * width + x) * 4;
      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];
      lumSum += 0.299 * r + 0.587 * g + 0.114 * b;
      lumSamples += 1;
      const nearEdge =
        x < x0 + (x1 - x0) * 0.08 ||
        x > x1 - (x1 - x0) * 0.08 ||
        y < y0 + (y1 - y0) * 0.08 ||
        y > y1 - (y1 - y0) * 0.08;
      if (nearEdge) {
        brSum += r;
        bgSum += g;
        bbSum += b;
        bCount += 1;
      }
    }
  }

  const refR = bCount ? brSum / bCount : 230;
  const refG = bCount ? bgSum / bCount : 230;
  const refB = bCount ? bbSum / bCount : 230;
  const avgLum = lumSum / Math.max(1, lumSamples);

  const doBgCleanup = options.removeBackground !== false && !useOriginalBackdrop;

  // Edge-connected flood-fill background mask preserves interior craft textures,
  // embroidery, mirror work, and highlights that happen to match the background.
  const bgMask = new Float32Array(width * height);
  if (doBgCleanup) {
    const visited = new Uint8Array(width * height);
    const queue = new Int32Array(width * height);
    let head = 0;
    let tail = 0;
    const hardThresh = 46;
    const softThresh = 74;

    const pushIfCandidate = (px: number, py: number) => {
      if (px < 0 || px >= width || py < 0 || py >= height) return;
      const pIdx = py * width + px;
      if (visited[pIdx]) return;
      const o = pIdx * 4;
      const dist = Math.hypot(d[o] - refR, d[o + 1] - refG, d[o + 2] - refB);
      if (dist <= softThresh) {
        visited[pIdx] = 1;
        bgMask[pIdx] =
          dist <= hardThresh ? 1 : Math.max(0, 1 - (dist - hardThresh) / (softThresh - hardThresh));
        queue[tail++] = pIdx;
      }
    };

    for (let x = 0; x < width; x++) {
      pushIfCandidate(x, 0);
      pushIfCandidate(x, height - 1);
    }
    for (let y = 0; y < height; y++) {
      pushIfCandidate(0, y);
      pushIfCandidate(width - 1, y);
    }

    while (head < tail) {
      const pIdx = queue[head++];
      const px = pIdx % width;
      const py = (pIdx - px) / width;
      if (bgMask[pIdx] > 0.25) {
        pushIfCandidate(px + 1, py);
        pushIfCandidate(px - 1, py);
        pushIfCandidate(px, py + 1);
        pushIfCandidate(px, py - 1);
      }
    }
  }

  // Gentle adaptive lighting preserving authentic craft colors
  const baseGain = avgLum < 110 ? 1.16 : avgLum < 145 ? 1.07 : 1.0;
  const exposureGain = Math.max(0.55, baseGain + (options.brightnessOffset || 0) / 100);
  const baseSat =
    options.category === "textile" || options.category === "jewelry" ? 1.08 : 1.05;
  const satBoost = Math.max(0.35, baseSat + (options.saturationOffset || 0) / 100);
  const baseContrast =
    options.category === "wood" || options.category === "metalwork" ? 1.07 : 1.04;
  const contrastBoost = Math.max(0.55, baseContrast + (options.contrastOffset || 0) / 100);

  for (let i = 0, pIdx = 0; i < d.length; i += 4, pIdx++) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    const alpha = doBgCleanup ? bgMask[pIdx] : 0;
    if (alpha > 0.98) {
      r = bgR;
      g = bgG;
      b = bgB;
    } else {
      r = Math.min(255, r * exposureGain);
      g = Math.min(255, g * exposureGain);
      b = Math.min(255, b * exposureGain);

      r = (r - 128) * contrastBoost + 128;
      g = (g - 128) * contrastBoost + 128;
      b = (b - 128) * contrastBoost + 128;

      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      r = gray + (r - gray) * satBoost;
      g = gray + (g - gray) * satBoost;
      b = gray + (b - gray) * satBoost;

      if (alpha > 0) {
        r = r * (1 - alpha) + bgR * alpha;
        g = g * (1 - alpha) + bgG * alpha;
        b = b * (1 - alpha) + bgB * alpha;
      }
    }

    d[i] = Math.max(0, Math.min(255, r));
    d[i + 1] = Math.max(0, Math.min(255, g));
    d[i + 2] = Math.max(0, Math.min(255, b));
    d[i + 3] = 255;
  }

  // Optional mild unsharp mask for clarity / sharpness
  const sharpAmount = Math.max(0, Math.min(0.55, (options.sharpnessOffset || 0) / 80));
  if (sharpAmount > 0.02) {
    const src = new Uint8ClampedArray(d);
    const w4 = width * 4;
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = y * w4 + x * 4;
        for (let c = 0; c < 3; c++) {
          const val =
            src[i + c] * (1 + 4 * sharpAmount) -
            (src[i - 4 + c] + src[i + 4 + c] + src[i - w4 + c] + src[i + w4 + c]) * sharpAmount;
          d[i + c] = Math.max(0, Math.min(255, val));
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL("image/jpeg", 0.88);
}

export async function exportResizedDownload(
  dataUrl: string,
  size: number,
  format: AspectFormat,
  filename: string
): Promise<void> {
  const img = await loadImage(dataUrl);
  const { width, height } = getDimensions(format, size);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const out = canvas.toDataURL("image/jpeg", 0.92);
  const link = document.createElement("a");
  link.href = out;
  link.download = `${filename}-${width}x${height}.jpg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function inspectVideoFrame(video: HTMLVideoElement): CameraTelemetry {
  const w = 96;
  const h = 72;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !video.videoWidth) {
    return { brightness: 140, sharpness: 18, centeringOk: true, hintKey: "guidanceReady" };
  }
  ctx.drawImage(video, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  let lumTotal = 0;
  let edgeTotal = 0;
  let centerContrast = 0;
  let borderContrast = 0;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      lumTotal += lum;
      const right = (y * w + (x + 1)) * 4;
      const lumR = 0.299 * data[right] + 0.587 * data[right + 1] + 0.114 * data[right + 2];
      const delta = Math.abs(lum - lumR);
      edgeTotal += delta;
      if (x > w * 0.25 && x < w * 0.75 && y > h * 0.2 && y < h * 0.8) centerContrast += delta;
      else borderContrast += delta;
    }
  }

  const pixels = (w - 2) * (h - 2);
  const brightness = Math.round(lumTotal / pixels);
  const sharpness = Math.round((edgeTotal / pixels) * 10) / 10;
  const centeringOk = centerContrast >= borderContrast * 0.42;

  let hintKey: CameraTelemetry["hintKey"] = "guidanceReady";
  if (brightness < 75) hintKey = "guidanceMoreLight";
  else if (sharpness < 4.5) hintKey = "guidanceHoldSteady";
  else if (!centeringOk) hintKey = "guidanceCenter";

  return { brightness, sharpness, centeringOk, hintKey };
}
