import type {
  AdminMetrics,
  Artisan,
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
    ) as Error & { status?: number; fieldErrors?: Record<string, string> };
    err.status = res.status;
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
    requestJson<{ order: MarketplaceOrder }>(`/api/orders/${id}`, {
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

  analyzeImage: (payload: {
    imageBase64: string;
    categoryHint: CraftCategory;
    language: LanguageCode;
  }) =>
    requestJson<{ jobId: string; analysis: ImageAnalysisOutput }>("/api/ai/analyze-image", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  enhanceImageCheck: (payload: {
    imageBase64: string;
    categoryHint?: CraftCategory;
    language: LanguageCode;
  }) =>
    requestJson<{
      jobId: string;
      aiVisionAvailable: boolean;
      externalBgRemovalConfigured: boolean;
      mode: "gemini_vision_plus_on_device" | "on_device_only";
      message: string;
      analysis?: ImageAnalysisOutput;
    }>("/api/ai/enhance-image", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  transcribeAudio: (payload: {
    audioBase64: string;
    mimeType: string;
    languageHint: LanguageCode;
  }) =>
    requestJson<{ jobId: string; transcript: string; detectedLanguage: LanguageCode }>(
      "/api/ai/transcribe",
      { method: "POST", body: JSON.stringify(payload) }
    ),

  generateCatalog: (payload: {
    transcript: string;
    sourceLanguage: LanguageCode;
    imageBase64?: string;
  }) =>
    requestJson<{
      jobId: string;
      catalog: CatalogOutput & { dimensions?: string; technique?: string };
    }>("/api/ai/catalog", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  suggestPrice: (payload: {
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
  }) =>
    requestJson<{
      jobId: string;
      pricing: PricingResponse & {
        manufacturingCost?: number;
        estimatedProfit?: number;
        wholesalePrice?: number;
        desiredMarginPct?: number;
        moq?: number;
        costPlusPrice?: number;
        marketAnchorPrice?: number;
      };
    }>("/api/ai/pricing", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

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
