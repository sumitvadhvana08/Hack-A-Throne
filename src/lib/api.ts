import type {
  AdminMetrics,
  Artisan,
  BackdropStyle,
  BootstrapPayload,
  BuyerInquiry,
  BuyerProfile,
  BuyerSearchResult,
  CatalogOutput,
  ChatMessage,
  CraftCategory,
  ImageAnalysisOutput,
  LanguageCode,
  MarketplaceOrder,
  PricingResponse,
  Product,
} from "../types/index.ts";

import { authApi, clearAuthSession, getAccessToken } from "./authApi.ts";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"
).replace(/\/+$/, "");

const AI_TIMEOUT_MS = 45_000;

function withCacheBust(url: string, stamp: number): string {
  if (!url || url.startsWith("data:") || url.startsWith("blob:")) return url;
  const resolved = resolveBackendAssetUrl(url);
  const sep = resolved.includes("?") ? "&" : "?";
  return `${resolved}${sep}t=${stamp}`;
}

export type ImageStyleOption = "STUDIO" | "LIFESTYLE" | "AUTO";

export interface EnhancedImageVariant {
  url: string;
  method: "gemini_image" | "cloudflare_flux" | "ai_cutout" | "java_cutout" | "java_basic";
  style: "STUDIO" | "LIFESTYLE";
  aiGeneratedScene: boolean;
  imageOrigin: "ai_generated_scene" | "ai_cutout" | "java_basic";
}

export interface EnhanceImageApiResult {
  jobId: string;
  primaryImage: EnhancedImageVariant;
  galleryImages: EnhancedImageVariant[];
  originalImageUrl: string;
  sameProductVerified: boolean;
  detectedProduct?: { type: string; category: string; confidence: number };
  verification?: {
    colorDistance: number;
    silhouetteIoU: number;
    hashDistance: number;
    aspectOk: boolean;
    passed: boolean;
    judgeSkipped: boolean;
    reason?: string;
  };
  warnings: string[];
  notes: string[];
  width: number;
  height: number;
  durationMs: number;
  enhancedImageUrl: string;
  method: "gemini_image" | "cloudflare_flux" | "java_cutout" | "java_basic";
  backgroundRemoved: boolean;
  colorAccuracyOk: boolean;
}

export function resolveBackendAssetUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith("/uploads/")) return `${API_BASE_URL}${url}`;
  return url;
}

async function fetchToBlob(source: string | Blob): Promise<Blob> {
  if (source instanceof Blob) return source;
  const res = await fetch(source);
  return await res.blob();
}

async function requestMultipart<T>(
  url: string,
  formData: FormData,
  options?: { signal?: AbortSignal; timeoutMs?: number },
  retried = false
): Promise<T> {
  const token = getAccessToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options?.timeoutMs ?? AI_TIMEOUT_MS);
  const onExternalAbort = () => controller.abort();
  options?.signal?.addEventListener("abort", onExternalAbort);

  try {
    const fullUrl = url.startsWith("http") ? url : `${API_BASE_URL}${url}`;
    const res = await fetch(fullUrl, {
      method: "POST",
      headers,
      body: formData,
      signal: controller.signal,
    });

    if (res.status === 401 && !retried && token) {
      const newToken = await authApi.tryRefreshToken();
      if (newToken) {
        return requestMultipart<T>(url, formData, options, true);
      }
      clearAuthSession();
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const retryHeader = Number(res.headers.get("Retry-After"));
      const retryBody = (data as { retryAfterSeconds?: number }).retryAfterSeconds;
      const err = new Error(
        (data as { message?: string; error?: string }).message ||
          (data as { error?: string }).error ||
          `Request failed (${res.status})`
      ) as Error & {
        status?: number;
        code?: string;
        fieldErrors?: Record<string, string>;
        retryAfterSeconds?: number;
      };
      err.status = res.status;
      err.code = (data as { code?: string }).code;
      err.fieldErrors = (data as { fieldErrors?: Record<string, string> }).fieldErrors;
      if (typeof retryBody === "number" && Number.isFinite(retryBody) && retryBody > 0) {
        err.retryAfterSeconds = Math.ceil(retryBody);
      } else if (Number.isFinite(retryHeader) && retryHeader > 0) {
        err.retryAfterSeconds = Math.ceil(retryHeader);
      }
      throw err;
    }
    return data as T;
  } finally {
    clearTimeout(timeoutId);
    options?.signal?.removeEventListener("abort", onExternalAbort);
  }
}

async function requestJson<T>(
  url: string,
  options?: RequestInit,
  retried = false
): Promise<T> {
  const token = getAccessToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const fullUrl = url.startsWith("http") ? url : `${API_BASE_URL}${url}`;
  const res = await fetch(fullUrl, {
    ...options,
    headers,
  });

  if (res.status === 401 && !retried && token) {
    const newToken = await authApi.tryRefreshToken();
    if (newToken) {
      return requestJson<T>(url, options, true);
    }
    clearAuthSession();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(
      (data as { message?: string; error?: string }).message ||
        (data as { error?: string }).error ||
        `Request failed (${res.status})`
    ) as Error & { status?: number; code?: string; fieldErrors?: Record<string, string> };
    err.status = res.status;
    err.code = (data as { code?: string }).code;
    err.fieldErrors = (data as { fieldErrors?: Record<string, string> }).fieldErrors;
    throw err;
  }
  return data as T;
}

export const api = {
  health: () => requestJson<{ ok: boolean; service: string; geminiConfigured: boolean }>("/api/health"),

  bootstrap: () => requestJson<BootstrapPayload>("/api/bootstrap"),

  otpDemo: (phone: string, preferredLanguage: LanguageCode) =>
    requestJson<{
      simulated: boolean;
      demoOtp: string;
      message: string;
      artisan: Artisan;
    }>("/api/auth/otp-demo", {
      method: "POST",
      body: JSON.stringify({ phone, preferredLanguage }),
    }),

  updateArtisan: (id: string, patch: Partial<Artisan>) =>
    requestJson<{ artisan: Artisan }>(`/api/artisans/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),

  getBuyerProfile: () =>
    requestJson<{ buyerProfile: BuyerProfile }>("/api/buyer/profile"),

  updateBuyerProfile: (patch: Partial<BuyerProfile>) =>
    requestJson<{ buyerProfile: BuyerProfile }>("/api/buyer/profile", {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),

  getBuyerSummary: () =>
    requestJson<{
      savedProductsCount: number;
      savedArtisansCount: number;
      savedItemsCount: number;
      openRfqsCount: number;
      activeOrdersCount: number;
      unreadMessagesCount: number;
    }>("/api/buyer/me/summary"),

  getBuyerSaved: () =>
    requestJson<{
      savedProducts: Product[];
      savedArtisans: Artisan[];
      savedProductIds: string[];
      savedArtisanIds: string[];
    }>("/api/buyer/saved"),

  toggleSavedProduct: (id: string) =>
    requestJson<{ savedProductIds: string[] }>(`/api/buyer/saved/products/${id}`, { method: "POST" }),

  toggleSavedArtisan: (id: string) =>
    requestJson<{ savedArtisanIds: string[] }>(`/api/buyer/saved/artisans/${id}`, { method: "POST" }),

  subscribeNewsletter: (email: string) =>
    requestJson<{ subscribed: boolean; subscribers: number }>("/api/newsletter", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  getCategories: () =>
    requestJson<{ categories: Array<{ category: CraftCategory; count: number }> }>("/api/categories"),

  getArtisans: () =>
    requestJson<{ artisans: Artisan[] }>("/api/artisans"),

  getArtisan: (id: string) =>
    requestJson<{ artisan: Artisan }>(`/api/artisans/${id}`),

  getProducts: (params?: {
    category?: string;
    artisanId?: string;
    search?: string;
    minPrice?: number;
    maxPrice?: number;
    maxMoq?: number;
    sort?: string;
    page?: number;
    size?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && String(v).trim() !== "") {
          qs.set(k, String(v));
        }
      });
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return requestJson<{
      products: Product[];
      page: number;
      size: number;
      totalElements: number;
      totalPages: number;
    }>(`/api/products${suffix}`);
  },

  getProduct: (id: string) =>
    requestJson<{ product: Product; artisan: Artisan }>(`/api/products/${id}`),

  createProduct: (payload: Partial<Product>) =>
    requestJson<{ product: Product }>("/api/products", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateProduct: (id: string, patch: Partial<Product>) =>
    requestJson<{ product: Product }>(`/api/products/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),

  deleteProduct: (id: string) =>
    requestJson<{ deleted: boolean }>(`/api/products/${id}`, { method: "DELETE" }),

  getGemExport: (id: string) =>
    requestJson<{
      simulatedIntegration: boolean;
      notice: string;
      gemPayload: Record<string, unknown>;
    }>(`/api/products/${id}/gem-export`),

  downloadProductPdf: async (id: string, fallbackName = "product"): Promise<void> => {
    const token = getAccessToken();
    const res = await fetch(`${API_BASE_URL}/api/products/${encodeURIComponent(id)}/pdf`, {
      method: "GET",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      credentials: "include",
    });
    if (!res.ok) {
      let msg = "Could not generate product PDF.";
      try {
        const err = (await res.json()) as { message?: string };
        if (err?.message) msg = err.message;
      } catch {
        // ignore non-JSON error
      }
      throw new Error(msg);
    }
    const blob = await res.blob();
    const cd = res.headers.get("Content-Disposition") || "";
    const match = cd.match(/filename="?([^";]+)"?/i);
    const safeSlug = (fallbackName || "product")
      .replace(/[^A-Za-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48);
    const filename = match?.[1] || `${safeSlug || "product"}-details.pdf`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  },

  getInquiries: (status?: string) =>
    requestJson<{ inquiries: BuyerInquiry[] }>(
      status ? `/api/inquiries?status=${encodeURIComponent(status)}` : "/api/inquiries"
    ),

  getInquiry: (id: string) =>
    requestJson<{ inquiry: BuyerInquiry }>(`/api/inquiries/${id}`),

  createInquiry: (payload: {
    productId: string;
    buyerName: string;
    organization: string;
    buyerType: BuyerInquiry["buyerType"];
    quantity: number;
    offeredPricePerUnit: number;
    deliveryLocation?: string;
    requiredByDate?: string;
    message: string;
  }) =>
    requestJson<{ inquiry: BuyerInquiry }>("/api/inquiries", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  respondInquiry: (
    id: string,
    payload: {
      status: BuyerInquiry["status"];
      actor?: "buyer" | "seller";
      artisanResponse?: string;
      counterPricePerUnit?: number;
      productionTimelineDays?: number;
    }
  ) =>
    requestJson<{ inquiry: BuyerInquiry; createdOrder?: MarketplaceOrder }>(
      `/api/inquiries/${id}/respond`,
      {
        method: "POST",
        body: JSON.stringify({
          action: payload.status.toUpperCase(),
          counterPricePerUnit: payload.counterPricePerUnit,
          productionTimelineDays: payload.productionTimelineDays,
          note: payload.artisanResponse,
        }),
      }
    ),

  getOrders: () => requestJson<{ orders: MarketplaceOrder[] }>("/api/orders"),

  getOrder: (id: string) => requestJson<{ order: MarketplaceOrder }>(`/api/orders/${id}`),

  updateOrderStatus: (id: string, status: MarketplaceOrder["status"]) =>
    requestJson<{ order: MarketplaceOrder }>(`/api/seller/orders/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  getMessageThreads: () =>
    requestJson<{
      threads: Array<{
        threadId: string;
        artisanId: string;
        artisanName: string;
        unreadCount: number;
        lastMessage: ChatMessage;
      }>;
    }>("/api/messages/threads"),

  markThreadRead: (artisanId: string) =>
    requestJson<{ markedRead: number }>("/api/messages/read", {
      method: "POST",
      body: JSON.stringify({ artisanId: Number(artisanId) }),
    }),

  getSellerMessageThreads: () =>
    requestJson<{
      threads: Array<{
        threadId: string;
        buyerId: string;
        buyerOrg: string;
        unreadCount: number;
        lastMessage: ChatMessage;
      }>;
    }>("/api/seller/messages/threads"),

  sendSellerMessage: (payload: {
    buyerId: string;
    productId?: string;
    text: string;
    language: LanguageCode;
  }) =>
    requestJson<{ message: ChatMessage }>("/api/seller/messages", {
      method: "POST",
      body: JSON.stringify({
        buyerId: Number(payload.buyerId),
        productId: payload.productId ? Number(payload.productId) : null,
        text: payload.text,
        language: payload.language,
      }),
    }),

  markSellerThreadRead: (buyerId: string) =>
    requestJson<{ markedRead: number }>("/api/seller/messages/read", {
      method: "POST",
      body: JSON.stringify({ buyerId: Number(buyerId) }),
    }),

  sendMessage: (payload: {
    artisanId: string;
    artisanName?: string;
    buyerOrg?: string;
    productId?: string;
    productTitle?: string;
    senderRole: "buyer" | "seller";
    senderName: string;
    text: string;
    language: LanguageCode;
  }) =>
    requestJson<{ message: ChatMessage }>("/api/messages", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  markNotificationRead: (id: string) =>
    requestJson(`/api/notifications/${id}/read`, { method: "POST" }),

  getAdminMetrics: () => requestJson<AdminMetrics>("/api/admin/metrics"),

  analyzeImage: async (payload: {
    imageBase64: string;
    categoryHint: CraftCategory;
    language: LanguageCode;
    signal?: AbortSignal;
  }) => {
    const blob = await fetchToBlob(payload.imageBase64);
    const form = new FormData();
    form.append("image", blob, "product.jpg");
    form.append("categoryHint", payload.categoryHint);
    form.append("language", payload.language);
    const raw = await requestMultipart<{
      jobId: string;
      dataOrigin: string;
      analysis: {
        qualityScore: number;
        lightingScore: number;
        blurScore: number;
        backgroundCluttered: boolean;
        productDetected: boolean;
        detectedCategory: string;
        dominantColors: string[];
        issues: string[];
        userTips: string[];
        recommendedBackdrop: BackdropStyle;
        dataOrigin: string;
      };
    }>("/api/ai/analyze-image", form, { signal: payload.signal });

    const a = raw.analysis;
    const label: ImageAnalysisOutput["qualityScoreLabel"] =
      a.lightingScore < 55
        ? "needs_light"
        : a.backgroundCluttered
          ? "busy_background"
          : a.qualityScore >= 75
            ? "good"
            : "needs_centering";
    const allowedCats: CraftCategory[] = ["textile", "pottery", "metalwork", "wood", "jewelry"];
    const detected = allowedCats.includes(a.detectedCategory as CraftCategory)
      ? (a.detectedCategory as CraftCategory)
      : payload.categoryHint;
    const mapped: ImageAnalysisOutput & { dataOrigin?: string; issues?: string[]; dominantColors?: string[] } = {
      qualityScoreLabel: label,
      detectedCraft: detected,
      lightingFeedback: `Lighting score: ${a.lightingScore}/100`,
      framingFeedback: `Focus/blur score: ${a.blurScore}/100`,
      backgroundFeedback: a.backgroundCluttered ? "Background looks busy; studio backdrop recommended." : "Clean framing detected.",
      recommendedBackdrop: a.recommendedBackdrop || "white",
      spokenTip: a.userTips?.[0] || "Hold steady and use bright daylight.",
      materialNotes: a.issues?.length ? a.issues.join(" ") : "Ready for catalog listing.",
      dataOrigin: raw.dataOrigin || a.dataOrigin,
      issues: a.issues,
      dominantColors: a.dominantColors,
    };
    return { jobId: raw.jobId, dataOrigin: raw.dataOrigin, analysis: mapped };
  },

  enhanceImage: async (payload: {
    image: string | Blob;
    backdrop?: BackdropStyle;
    aspectRatio?: "1:1" | "4:3" | "4:5";
    outputSize?: number;
    imageStyle?: ImageStyleOption;
    categoryHint?: CraftCategory;
    signal?: AbortSignal;
  }): Promise<EnhanceImageApiResult> => {
    const blob = await fetchToBlob(payload.image);
    const form = new FormData();
    form.append("image", blob, "product.jpg");
    form.append("backdrop", payload.backdrop || "white");
    form.append("aspectRatio", payload.aspectRatio || "1:1");
    form.append("outputSize", String(payload.outputSize || 1600));
    form.append("imageStyle", payload.imageStyle || "AUTO");
    if (payload.categoryHint) {
      form.append("categoryHint", payload.categoryHint);
    }
    const raw = await requestMultipart<{
      jobId: string;
      primaryImage?: EnhancedImageVariant;
      galleryImages?: EnhancedImageVariant[];
      enhancedImageUrl: string;
      originalImageUrl: string;
      method: "gemini_image" | "cloudflare_flux" | "java_cutout" | "java_basic";
      backgroundRemoved: boolean;
      colorAccuracyOk: boolean;
      sameProductVerified?: boolean;
      detectedProduct?: { type: string; category: string; confidence: number };
      verification?: EnhanceImageApiResult["verification"];
      warnings?: string[];
      width: number;
      height: number;
      durationMs?: number;
      notes: string[];
    }>("/api/ai/enhance-image", form, { signal: payload.signal, timeoutMs: 90_000 });
    const stamp = Date.now();
    const primaryUrl = withCacheBust(raw.primaryImage?.url || raw.enhancedImageUrl, stamp);
    const fallbackOrigin: EnhancedImageVariant["imageOrigin"] =
      raw.method === "gemini_image" || raw.method === "cloudflare_flux"
        ? "ai_generated_scene"
        : raw.method === "java_cutout"
          ? "ai_cutout"
          : "java_basic";
    const primaryImage: EnhancedImageVariant = raw.primaryImage
      ? {
          ...raw.primaryImage,
          url: primaryUrl,
        }
      : {
          url: primaryUrl,
          method: raw.method,
          style: "STUDIO",
          aiGeneratedScene: fallbackOrigin === "ai_generated_scene",
          imageOrigin: fallbackOrigin,
        };
    const galleryImages: EnhancedImageVariant[] = (raw.galleryImages || []).map((img) => ({
      ...img,
      url: withCacheBust(img.url, stamp),
    }));
    return {
      jobId: raw.jobId,
      primaryImage,
      galleryImages,
      originalImageUrl: withCacheBust(raw.originalImageUrl, stamp),
      sameProductVerified: raw.sameProductVerified ?? true,
      detectedProduct: raw.detectedProduct,
      verification: raw.verification,
      warnings: raw.warnings || [],
      notes: raw.notes || [],
      width: raw.width,
      height: raw.height,
      durationMs: raw.durationMs ?? 0,
      enhancedImageUrl: withCacheBust(raw.enhancedImageUrl || primaryImage.url, stamp),
      method: raw.method,
      backgroundRemoved: raw.backgroundRemoved,
      colorAccuracyOk: raw.colorAccuracyOk,
    };
  },

  enhanceImageCheck: async (payload: {
    imageBase64: string;
    categoryHint?: CraftCategory;
    language: LanguageCode;
    backdrop?: BackdropStyle;
    aspectRatio?: "1:1" | "4:3" | "4:5";
  }) => {
    const [enhancedRes, analysisRes] = await Promise.all([
      api.enhanceImage({
        image: payload.imageBase64,
        backdrop: payload.backdrop || "white",
        aspectRatio: payload.aspectRatio || "4:3",
      }),
      api.analyzeImage({
        imageBase64: payload.imageBase64,
        categoryHint: payload.categoryHint || "pottery",
        language: payload.language,
      }),
    ]);
    return {
      jobId: enhancedRes.jobId,
      aiVisionAvailable: analysisRes.dataOrigin === "gemini",
      externalBgRemovalConfigured: enhancedRes.backgroundRemoved,
      mode: enhancedRes.method === "gemini_image" ? "gemini_vision_plus_on_device" as const : "on_device_only" as const,
      method: enhancedRes.method,
      backgroundRemoved: enhancedRes.backgroundRemoved,
      colorAccuracyOk: enhancedRes.colorAccuracyOk,
      sameProductVerified: enhancedRes.sameProductVerified ?? true,
      warnings: enhancedRes.warnings ?? [],
      enhancedImageUrl: enhancedRes.enhancedImageUrl,
      originalImageUrl: enhancedRes.originalImageUrl,
      message: enhancedRes.notes?.[0] || "Basic enhancement applied",
      analysis: analysisRes.analysis,
    };
  },

  transcribeAudio: async (payload: {
    audioBase64: string;
    mimeType: string;
    languageHint: LanguageCode;
    signal?: AbortSignal;
  }) => {
    const blob = await fetchToBlob(payload.audioBase64);
    const form = new FormData();
    form.append("audio", blob, "voice.webm");
    form.append("sourceLanguage", payload.languageHint);
    return requestMultipart<{
      jobId: string;
      transcript: string;
      detectedLanguage: LanguageCode;
      dataOrigin?: string;
      message?: string;
    }>("/api/ai/transcribe", form, { signal: payload.signal });
  },

  generateCatalog: async (payload: {
    transcript: string;
    sourceLanguage: LanguageCode;
    category?: CraftCategory;
    imageBase64?: string;
    extraNotes?: string;
    signal?: AbortSignal;
  }) => {
    const raw = await requestJson<{
      jobId: string;
      dataOrigin: string;
      catalog: {
        en: { title: string; shortDescription: string; longDescription: string; bullets: string[]; tags: string[] };
        hi: { title: string; shortDescription: string; longDescription: string; bullets: string[]; tags: string[] };
        materials: string[];
        color: string;
        technique: string;
        suggestedDimensions: string;
        careInstructions: string;
        hsnCode: string;
        gemCategory: string;
        productionDaysEstimate: number;
        dataOrigin: string;
      };
    }>("/api/ai/catalog", {
      method: "POST",
      signal: payload.signal,
      body: JSON.stringify({
        transcript: payload.transcript,
        sourceLanguage: payload.sourceLanguage,
        category: payload.category,
        imageBase64: payload.imageBase64,
        extraNotes: payload.extraNotes,
      }),
    });
    const c = raw.catalog;
    const mapped: CatalogOutput & { dimensions?: string; technique?: string; dataOrigin?: string } = {
      detectedLanguage: payload.sourceLanguage,
      titleEn: c.en.title,
      titleHi: c.hi.title,
      descriptionEn: c.en.longDescription || c.en.shortDescription,
      descriptionHi: c.hi.longDescription || c.hi.shortDescription,
      bulletsEn: c.en.bullets || [],
      bulletsHi: c.hi.bullets || [],
      tags: c.en.tags || [],
      category: payload.category || "textile",
      materials: c.materials || [],
      hsnCode: c.hsnCode,
      gemCategory: c.gemCategory,
      artisanConfirmText: "Please review generated details before publishing.",
      dimensions: c.suggestedDimensions,
      technique: c.technique,
      dataOrigin: raw.dataOrigin || c.dataOrigin,
    };
    return { jobId: raw.jobId, dataOrigin: raw.dataOrigin, catalog: mapped };
  },

  suggestPrice: async (payload: {
    title: string;
    description: string;
    category: CraftCategory;
    materials: string[];
    rawMaterialCost: number;
    laborHours: number;
    hourlyLaborRate: number;
    manufacturingCost?: number;
    packagingCost: number;
    transportCost?: number;
    desiredMarginPct?: number;
    moq?: number;
    language: LanguageCode;
    signal?: AbortSignal;
  }) => {
    const raw = await requestJson<{
      jobId: string;
      dataOrigin: string;
      pricing: {
        floorCost: number;
        suggestedPrice: number;
        fairRangeMin: number;
        fairRangeMax: number;
        breakdown: { materials: number; labor: number; packaging: number; transport: number; margin: number };
        bulkTiers: Array<{ minQty: number; unitPrice: number; discountPct: number }>;
        comparables: PricingResponse["comparables"];
        marketTrendPct: number;
        qualityTier: string;
        reasonEn: string;
        reasonHi: string;
        tips: string[];
        warnings: string[];
        dataOrigin: string;
        referenceNote: string;
      };
    }>("/api/ai/pricing", {
      method: "POST",
      signal: payload.signal,
      body: JSON.stringify({
        category: payload.category,
        titleEn: payload.title,
        descriptionEn: payload.description,
        materials: payload.materials,
        rawMaterialCost: payload.rawMaterialCost,
        laborHours: payload.laborHours,
        hourlyLaborRate: payload.hourlyLaborRate,
        packagingCost: (payload.packagingCost || 0) + (payload.manufacturingCost || 0),
        transportCost: payload.transportCost || 0,
        desiredMarginPct: payload.desiredMarginPct ?? 35,
        quantity: payload.moq ?? 1,
      }),
    });
    const p = raw.pricing;
    const mapped: PricingResponse & {
      manufacturingCost?: number;
      estimatedProfit?: number;
      wholesalePrice?: number;
      desiredMarginPct?: number;
      moq?: number;
      costPlusPrice?: number;
      marketAnchorPrice?: number;
      dataOrigin?: string;
      warnings?: string[];
      tips?: string[];
      reasonHi?: string;
      qualityTier?: string;
    } = {
      suggestedPrice: p.suggestedPrice,
      fairRangeMin: p.fairRangeMin,
      fairRangeMax: p.fairRangeMax,
      trendAdjustmentPct: p.marketTrendPct,
      baseFloorCost: p.floorCost,
      marginPct: payload.desiredMarginPct ?? 35,
      breakdown: {
        rawMaterial: p.breakdown.materials,
        labor: p.breakdown.labor,
        packaging: p.breakdown.packaging,
        transport: p.breakdown.transport,
        fairMargin: p.breakdown.margin,
      },
      bulkTiers: p.bulkTiers || [],
      comparables: p.comparables || [],
      reasonText: payload.language === "hi" ? p.reasonHi : p.reasonEn,
      datasetLabel: "SIMULATED_SEED_DATA" as const,
      aiReasoningUsed: p.dataOrigin === "gemini+benchmarks",
      estimatedProfit: Math.round(p.suggestedPrice - p.floorCost),
      wholesalePrice: Math.round((p.suggestedPrice * 0.9) / 10) * 10,
      dataOrigin: p.dataOrigin,
      warnings: p.warnings,
      tips: p.tips,
      reasonHi: p.reasonHi,
      qualityTier: p.qualityTier,
    };
    return { jobId: raw.jobId, dataOrigin: raw.dataOrigin, pricing: mapped };
  },

  buyerAISearch: (query: string) =>
    requestJson<{ jobId: string; result: BuyerSearchResult }>("/api/ai/buyer-search", {
      method: "POST",
      body: JSON.stringify({ query }),
    }),

  translateMessage: (text: string, targetLanguage: LanguageCode) =>
    requestJson<{ translatedText: string; targetLanguage: LanguageCode }>("/api/ai/translate", {
      method: "POST",
      body: JSON.stringify({ text, targetLanguage }),
    }),

  tts: (text: string, language: LanguageCode) =>
    requestJson<{ audioBase64: string; mimeType: string }>("/api/ai/tts", {
      method: "POST",
      body: JSON.stringify({ text, language }),
    }),
};
