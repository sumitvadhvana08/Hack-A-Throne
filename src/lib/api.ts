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

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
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

  updateBuyerProfile: (patch: Partial<BuyerProfile>) =>
    requestJson<{ buyerProfile: BuyerProfile }>("/api/buyer/profile", {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),

  toggleSavedProduct: (id: string) =>
    requestJson<{ savedProductIds: string[] }>(`/api/buyer/saved/products/${id}`, { method: "POST" }),

  toggleSavedArtisan: (id: string) =>
    requestJson<{ savedArtisanIds: string[] }>(`/api/buyer/saved/artisans/${id}`, { method: "POST" }),

  subscribeNewsletter: (email: string) =>
    requestJson<{ subscribed: boolean; subscribers: number }>("/api/newsletter", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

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
        body: JSON.stringify(payload),
      }
    ),

  updateOrderStatus: (id: string, status: MarketplaceOrder["status"]) =>
    requestJson<{ order: MarketplaceOrder }>(`/api/orders/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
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
