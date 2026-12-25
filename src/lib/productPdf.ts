import { resolveBackendAssetUrl } from "./api.ts";
import type { LanguageCode, Product } from "../types/index.ts";

const PAGE_W = 1240; // A4 @ ~150 DPI
const PAGE_H = 1754;
const PDF_PT_W = 595.28;
const PDF_PT_H = 841.89;
const FONT_STACK =
  '"Noto Sans Gujarati", "Noto Sans Devanagari", "Nirmala UI", "Inter", "Segoe UI", system-ui, sans-serif';

async function loadImageForCanvas(rawUrl: string): Promise<HTMLImageElement | null> {
  if (!rawUrl) return null;
  const resolved = resolveBackendAssetUrl(rawUrl);

  // Try fetching as Blob first so cross-origin backend /uploads/* never taints the canvas
  let objectUrl: string | null = null;
  try {
    if (!resolved.startsWith("data:") && !resolved.startsWith("blob:")) {
      const resp = await fetch(resolved, { mode: "cors", credentials: "omit" });
      if (resp.ok) {
        const blob = await resp.blob();
        objectUrl = URL.createObjectURL(blob);
      }
    }
  } catch {
    // Fall back to direct image load below
  }

  return await new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const cleanup = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    img.onload = () => {
      cleanup();
      resolve(img);
    };
    img.onerror = () => {
      cleanup();
      resolve(null);
    };
    img.src = objectUrl || resolved;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        if (lines.length === maxLines) {
          lines[maxLines - 1] = truncateToWidth(ctx, `${lines[maxLines - 1]}...`, maxWidth);
          return lines;
        }
      }
      // Handle very long single tokens
      if (ctx.measureText(word).width > maxWidth) {
        current = truncateToWidth(ctx, word, maxWidth);
      } else {
        current = word;
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function truncateToWidth(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}...`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}...`;
}

function concatBytes(chunks: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const merged = new Uint8Array(new ArrayBuffer(total));
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }
  return merged;
}

/**
 * Builds a valid single-page A4 PDF 1.4 binary wrapping a JPEG canvas image stream (/DCTDecode).
 * Preserves Gujarati, Devanagari, ₹, and Latin scripts accurately via browser native text shaping.
 */
function buildPdfFromJpeg(jpegBytes: Uint8Array, widthPx: number, heightPx: number): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [0]; // object 0
  let bytePos = 0;

  const pushStr = (s: string) => {
    const b = enc.encode(s);
    parts.push(b);
    bytePos += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    parts.push(b);
    bytePos += b.length;
  };
  const beginObj = (id: number) => {
    offsets[id] = bytePos;
    pushStr(`${id} 0 obj\n`);
  };

  pushStr("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  // 1: Catalog
  beginObj(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // 2: Pages
  beginObj(2);
  pushStr("<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

  // 3: Page (A4 portrait)
  beginObj(3);
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PDF_PT_W} ${PDF_PT_H}] ` +
      `/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (JPEG stream)
  beginObj(4);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${widthPx} /Height ${heightPx} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr("\nendstream\nendobj\n");

  // 5: Content stream placing the image full-bleed across the A4 page
  const contentStream = `q\n${PDF_PT_W} 0 0 ${PDF_PT_H} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentBytes = enc.encode(contentStream);
  beginObj(5);
  pushStr(`<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushStr("endstream\nendobj\n");

  // xref table
  const xrefPos = bytePos;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr("0000000000 65535 f \n");
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`
  );
  return concatBytes(parts);
}

function sanitizeFileName(raw: string): string {
  const cleaned = (raw || "product")
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]+/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return cleaned || "product";
}

export async function exportProductToPdf(
  product: Product,
  options?: { categoryLabel?: string; language?: LanguageCode }
): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed with system fonts
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable for PDF export.");

  // Page background
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  // Header band
  ctx.fillStyle = "#0c1a3d";
  ctx.fillRect(0, 0, PAGE_W, 132);

  // Lime brand badge dot
  ctx.fillStyle = "#c6f03a";
  drawRoundedRect(ctx, 64, 38, 52, 52, 14);
  ctx.fill();
  ctx.fillStyle = "#0c1a3d";
  ctx.font = `700 28px ${FONT_STACK}`;
  ctx.fillText("K", 80, 74);

  ctx.fillStyle = "#ffffff";
  ctx.font = `700 32px ${FONT_STACK}`;
  ctx.fillText("KalaSetu Marketplace", 134, 66);
  ctx.fillStyle = "#b9c8e8";
  ctx.font = `400 18px ${FONT_STACK}`;
  ctx.fillText("Product Specification Sheet · Artisan Catalog", 134, 96);

  // Right header: SKU + status pill
  const skuLabel = `SKU: ${product.sku || `KS-${product.id}`}`;
  ctx.font = `600 18px ${FONT_STACK}`;
  ctx.fillStyle = "#e2e8f0";
  const skuW = ctx.measureText(skuLabel).width;
  ctx.fillText(skuLabel, PAGE_W - 64 - skuW, 60);

  const statusText = product.published ? "PUBLISHED" : "DRAFT";
  ctx.font = `700 15px ${FONT_STACK}`;
  const stW = ctx.measureText(statusText).width + 28;
  ctx.fillStyle = product.published ? "#c6f03a" : "#334155";
  drawRoundedRect(ctx, PAGE_W - 64 - stW, 74, stW, 30, 15);
  ctx.fill();
  ctx.fillStyle = product.published ? "#0c1a3d" : "#ffffff";
  ctx.fillText(statusText, PAGE_W - 64 - stW + 14, 95);

  const marginX = 64;
  const contentW = PAGE_W - marginX * 2;
  let y = 172;

  // Top section: product image (left) + headline & pricing summary (right)
  const imgBoxW = 500;
  const imgBoxH = 440;
  ctx.fillStyle = "#f4f6fb";
  drawRoundedRect(ctx, marginX, y, imgBoxW, imgBoxH, 24);
  ctx.fill();
  ctx.strokeStyle = "#dce3f0";
  ctx.lineWidth = 2;
  ctx.stroke();

  const img = await loadImageForCanvas(product.imageUrl);
  if (img) {
    ctx.save();
    drawRoundedRect(ctx, marginX + 2, y + 2, imgBoxW - 4, imgBoxH - 4, 22);
    ctx.clip();
    const scale = Math.min(imgBoxW / img.width, imgBoxH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = marginX + (imgBoxW - dw) / 2;
    const dy = y + (imgBoxH - dh) / 2;
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(marginX, y, imgBoxW, imgBoxH);
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  } else {
    ctx.fillStyle = "#64748b";
    ctx.font = `500 22px ${FONT_STACK}`;
    const placeholder = "Product Image Unavailable";
    ctx.fillText(placeholder, marginX + (imgBoxW - ctx.measureText(placeholder).width) / 2, y + imgBoxH / 2);
  }

  // Right column details
  const rx = marginX + imgBoxW + 40;
  const rw = contentW - imgBoxW - 40;
  let ry = y + 26;

  // Category chip
  const catText = (options?.categoryLabel || product.category || "Craft").toUpperCase();
  ctx.font = `700 15px ${FONT_STACK}`;
  const catW = ctx.measureText(catText).width + 26;
  ctx.fillStyle = "#eef4ff";
  drawRoundedRect(ctx, rx, ry - 20, catW, 30, 15);
  ctx.fill();
  ctx.fillStyle = "#2563eb";
  ctx.fillText(catText, rx + 13, ry);
  ry += 38;

  // Primary Title
  const primaryTitle =
    options?.language === "hi" && product.titleHi
      ? product.titleHi
      : product.titleEn || product.titleHi || "Untitled Product";
  ctx.fillStyle = "#0c1a3d";
  ctx.font = `700 34px ${FONT_STACK}`;
  const titleLines = wrapText(ctx, primaryTitle, rw, 3);
  for (const line of titleLines) {
    ctx.fillText(line, rx, ry);
    ry += 44;
  }

  // Secondary Title (show other script if distinct)
  const secondaryTitle =
    primaryTitle === product.titleEn ? product.titleHi : product.titleEn;
  if (secondaryTitle && secondaryTitle.trim() && secondaryTitle.trim() !== primaryTitle.trim()) {
    ctx.fillStyle = "#475569";
    ctx.font = `500 22px ${FONT_STACK}`;
    const secLines = wrapText(ctx, secondaryTitle, rw, 2);
    for (const line of secLines) {
      ctx.fillText(line, rx, ry);
      ry += 30;
    }
  }

  ry += 10;
  ctx.fillStyle = "#64748b";
  ctx.font = `500 19px ${FONT_STACK}`;
  const artisanLine = `${product.artisanName || "Artisan"} · ${product.cluster || "Independent Cluster"}, ${product.state || "India"}`;
  for (const line of wrapText(ctx, artisanLine, rw, 2)) {
    ctx.fillText(line, rx, ry);
    ry += 26;
  }

  // 2x2 Pricing / Stock tiles
  ry = Math.max(ry + 18, y + imgBoxH - 188);
  const wholesale = product.wholesalePrice ?? Math.round(product.price * 0.9);
  const tileW = (rw - 16) / 2;
  const tileH = 84;
  const tiles = [
    { label: "SELLING PRICE", value: `₹${Number(product.price || 0).toLocaleString("en-IN")}`, bg: "#f8fafc", accent: "#0c1a3d" },
    { label: "WHOLESALE PRICE", value: `₹${Number(wholesale || 0).toLocaleString("en-IN")}`, bg: "#f8fafc", accent: "#0c1a3d" },
    { label: "MIN ORDER (MOQ)", value: `${product.moq || 1} units`, bg: "#f0fdf4", accent: "#166534" },
    { label: "AVAILABLE STOCK", value: `${product.stock ?? 0} units`, bg: "#eff6ff", accent: "#1e40af" },
  ];
  tiles.forEach((t, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const tx = rx + col * (tileW + 16);
    const ty = ry + row * (tileH + 16);
    ctx.fillStyle = t.bg;
    drawRoundedRect(ctx, tx, ty, tileW, tileH, 16);
    ctx.fill();
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#64748b";
    ctx.font = `700 13px ${FONT_STACK}`;
    ctx.fillText(t.label, tx + 18, ty + 28);
    ctx.fillStyle = t.accent;
    ctx.font = `700 28px ${FONT_STACK}`;
    ctx.fillText(t.value, tx + 18, ty + 64);
  });

  y += imgBoxH + 46;

  // Description section
  ctx.fillStyle = "#0c1a3d";
  ctx.font = `700 24px ${FONT_STACK}`;
  ctx.fillText("Product Description", marginX, y);
  y += 12;
  ctx.fillStyle = "#c6f03a";
  ctx.fillRect(marginX, y, 72, 4);
  y += 32;

  const descPrimary =
    options?.language === "hi" && product.descriptionHi
      ? product.descriptionHi
      : product.descriptionEn || product.descriptionHi || "No description provided.";
  ctx.fillStyle = "#334155";
  ctx.font = `400 21px ${FONT_STACK}`;
  const descLines = wrapText(ctx, descPrimary, contentW, 6);
  for (const line of descLines) {
    ctx.fillText(line, marginX, y);
    y += 31;
  }

  const descSecondary =
    descPrimary === product.descriptionEn ? product.descriptionHi : product.descriptionEn;
  if (descSecondary && descSecondary.trim() && descSecondary.trim() !== descPrimary.trim()) {
    y += 10;
    ctx.fillStyle = "#475569";
    ctx.font = `400 19px ${FONT_STACK}`;
    const secDescLines = wrapText(ctx, descSecondary, contentW, 4);
    for (const line of secDescLines) {
      ctx.fillText(line, marginX, y);
      y += 28;
    }
  }

  y += 28;

  // Specifications Grid
  ctx.fillStyle = "#0c1a3d";
  ctx.font = `700 24px ${FONT_STACK}`;
  ctx.fillText("Specifications", marginX, y);
  y += 12;
  ctx.fillStyle = "#c6f03a";
  ctx.fillRect(marginX, y, 72, 4);
  y += 24;

  const specs: Array<[string, string]> = [
    ["Materials", product.materials?.length ? product.materials.join(", ") : "—"],
    ["Color", product.color || "—"],
    ["Dimensions", product.dimensions || "—"],
    ["Weight", product.weight || "—"],
    ["HSN Code", product.hsnCode || "—"],
    ["GeM Category", product.gemCategory || "—"],
    ["Lead Time", product.productionDays ? `${product.productionDays} days` : "—"],
    ["Origin", `${product.cluster || "Independent Cluster"}, ${product.state || "India"}`],
  ];

  const colW = (contentW - 24) / 2;
  const rowH = 66;
  specs.forEach(([label, val], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = marginX + col * (colW + 24);
    const sy = y + row * (rowH + 12);
    ctx.fillStyle = "#f8fafc";
    drawRoundedRect(ctx, sx, sy, colW, rowH, 12);
    ctx.fill();
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#64748b";
    ctx.font = `700 13px ${FONT_STACK}`;
    ctx.fillText(label.toUpperCase(), sx + 16, sy + 24);
    ctx.fillStyle = "#0f172a";
    ctx.font = `600 19px ${FONT_STACK}`;
    ctx.fillText(truncateToWidth(ctx, val, colW - 32), sx + 16, sy + 50);
  });

  y += Math.ceil(specs.length / 2) * (rowH + 12) + 28;

  // Key Highlights / Bullets
  const bullets =
    options?.language === "hi" && product.bulletsHi?.length
      ? product.bulletsHi
      : product.bulletsEn?.length
        ? product.bulletsEn
        : product.bulletsHi || [];
  if (bullets.length > 0 && y < PAGE_H - 220) {
    ctx.fillStyle = "#0c1a3d";
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.fillText("Key Highlights", marginX, y);
    y += 12;
    ctx.fillStyle = "#c6f03a";
    ctx.fillRect(marginX, y, 72, 4);
    y += 30;
    ctx.fillStyle = "#334155";
    ctx.font = `400 20px ${FONT_STACK}`;
    for (const b of bullets.slice(0, 6)) {
      if (y > PAGE_H - 165) break;
      const lines = wrapText(ctx, `•  ${b}`, contentW, 2);
      for (const l of lines) {
        ctx.fillText(l, marginX, y);
        y += 29;
      }
    }
    y += 16;
  }

  // Tags row
  if (product.tags?.length && y < PAGE_H - 140) {
    let tx = marginX;
    ctx.font = `600 15px ${FONT_STACK}`;
    for (const tag of product.tags.slice(0, 10)) {
      const label = `#${tag}`;
      const tw = ctx.measureText(label).width + 24;
      if (tx + tw > PAGE_W - marginX) break;
      ctx.fillStyle = "#f1f5f9";
      drawRoundedRect(ctx, tx, y, tw, 30, 15);
      ctx.fill();
      ctx.fillStyle = "#334155";
      ctx.fillText(label, tx + 12, y + 20);
      tx += tw + 10;
    }
  }

  // Footer
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(marginX, PAGE_H - 96);
  ctx.lineTo(PAGE_W - marginX, PAGE_H - 96);
  ctx.stroke();

  ctx.fillStyle = "#64748b";
  ctx.font = `400 16px ${FONT_STACK}`;
  ctx.fillText(
    "Generated via KalaSetu Artisan Studio · Prices & availability subject to confirmation.",
    marginX,
    PAGE_H - 60
  );
  const dateStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const dateW = ctx.measureText(dateStr).width;
  ctx.fillText(dateStr, PAGE_W - marginX - dateW, PAGE_H - 60);

  // Encode JPEG -> PDF binary -> download
  const jpegBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Failed to render PDF image stream."))),
      "image/jpeg",
      0.92
    );
  });
  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
  const pdfBytes = buildPdfFromJpeg(jpegBytes, PAGE_W, PAGE_H);
  const pdfBlob = new Blob([pdfBytes], { type: "application/pdf" });

  const fileName = `${sanitizeFileName(product.titleEn || product.sku || product.id)}-details.pdf`;
  const url = URL.createObjectURL(pdfBlob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
