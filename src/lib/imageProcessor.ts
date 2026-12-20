import type { AspectFormat, BackdropStyle, CraftCategory } from "../types/index.ts";

export interface EnhanceOptions {
  backdrop: BackdropStyle;
  format: AspectFormat;
  category: CraftCategory;
  outputSize?: number;
  brightnessOffset?: number; // -40 .. +40
  contrastOffset?: number; // -30 .. +40
  saturationOffset?: number; // -40 .. +40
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

  const [bgR, bgG, bgB] = BACKDROP_RGB[options.backdrop] || BACKDROP_RGB.white;
  ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
  ctx.fillRect(0, 0, width, height);

  const srcRatio = img.width / img.height;
  const dstRatio = width / height;
  let drawW = width * 0.9;
  let drawH = height * 0.9;
  if (srcRatio > dstRatio) {
    drawH = drawW / srcRatio;
  } else {
    drawW = drawH * srcRatio;
  }
  const offsetX = (width - drawW) / 2;
  const offsetY = (height - drawH) / 2;

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

  const imageData = ctx.getImageData(0, 0, width, height);
  const d = imageData.data;

  let brSum = 0;
  let bgSum = 0;
  let bbSum = 0;
  let bCount = 0;
  let lumSum = 0;
  const sampleStep = Math.max(4, Math.floor(width / 40));

  for (let y = Math.floor(offsetY + 2); y < Math.floor(offsetY + drawH - 2); y += sampleStep) {
    for (let x = Math.floor(offsetX + 2); x < Math.floor(offsetX + drawW - 2); x += sampleStep) {
      const idx = (y * width + x) * 4;
      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];
      lumSum += 0.299 * r + 0.587 * g + 0.114 * b;
      const nearEdge =
        x < offsetX + drawW * 0.1 ||
        x > offsetX + drawW * 0.9 ||
        y < offsetY + drawH * 0.1 ||
        y > offsetY + drawH * 0.9;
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
  const avgLum = lumSum / Math.max(1, (drawW / sampleStep) * (drawH / sampleStep));

  const baseGain = avgLum < 120 ? 1.2 : avgLum < 160 ? 1.09 : 1.02;
  const exposureGain = Math.max(0.6, baseGain + (options.brightnessOffset || 0) / 100);
  const baseSat =
    options.category === "textile" || options.category === "jewelry" ? 1.12 : 1.08;
  const satBoost = Math.max(0.4, baseSat + (options.saturationOffset || 0) / 100);
  const baseContrast =
    options.category === "wood" || options.category === "metalwork" ? 1.1 : 1.06;
  const contrastBoost = Math.max(0.6, baseContrast + (options.contrastOffset || 0) / 100);
  const doBgCleanup = options.removeBackground !== false;

  const cx = width / 2;
  const cy = height / 2;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      let r = d[idx];
      let g = d[idx + 1];
      let b = d[idx + 2];

      const nx = (x - cx) / (width * 0.46);
      const ny = (y - cy) / (height * 0.46);
      const radial = Math.sqrt(nx * nx + ny * ny);
      const colorDist = Math.sqrt(
        (r - refR) * (r - refR) + (g - refG) * (g - refG) + (b - refB) * (b - refB)
      );

      if (doBgCleanup && radial > 0.72 && colorDist < 65) {
        const blend = Math.min(1, ((radial - 0.72) / 0.4) * (1 - colorDist / 70));
        r = r * (1 - blend) + bgR * blend;
        g = g * (1 - blend) + bgG * blend;
        b = b * (1 - blend) + bgB * blend;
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
      }

      d[idx] = Math.max(0, Math.min(255, r));
      d[idx + 1] = Math.max(0, Math.min(255, g));
      d[idx + 2] = Math.max(0, Math.min(255, b));
      d[idx + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL("image/jpeg", 0.85);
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
