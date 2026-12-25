export type LanguageCode = "en" | "hi" | "gu";

export type CraftCategory =
  | "textile"
  | "pottery"
  | "metalwork"
  | "wood"
  | "jewelry";

export type BackdropStyle = "white" | "stone" | "linen" | "ice";
export type AspectFormat = "1:1" | "4:3" | "4:5";

export type UserRole = "guest" | "seller" | "buyer" | "admin";

export interface Artisan {
  id: string;
  name: string;
  businessName?: string;
  cluster: string;
  state: string;
  craftFocus: CraftCategory;
  phoneMasked: string;
  contactPhone?: string;
  preferredLanguage: LanguageCode;
  verifiedGI: boolean;
  verifiedStatus: "verified" | "pending" | "standard";
  onboardedAt: string;
  monthlyRevenue: number;
  completedOrders: number;
  activeListings: number;
  productionCapacity: string;
  yearsOfExperience?: number;
  productsManufactured?: string;
  certifications?: string;
  bio: string;
  avatarUrl: string;
}

export interface BuyerProfile {
  id: string;
  businessName: string;
  contactPerson: string;
  businessCategory: string;
  businessType: "retailer" | "wholesaler" | "exporter" | "hospitality" | "institutional";
  location: string;
  preferredCategories: CraftCategory[];
  expectedMonthlyQty: string;
  verified: boolean;
}

export interface Product {
  id: string;
  sku: string;
  artisanId: string;
  artisanName: string;
  cluster: string;
  state: string;
  category: CraftCategory;
  imageUrl: string;
  originalImageUrl?: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  bulletsEn: string[];
  bulletsHi: string[];
  tags: string[];
  materials: string[];
  color?: string;
  dimensions?: string;
  weight?: string;
  productionDays?: number;
  hsnCode: string;
  gemCategory: string;
  rawMaterialCost: number;
  laborHours: number;
  hourlyLaborRate: number;
  packagingCost: number;
  transportCost?: number;
  suggestedPrice: number;
  priceRangeMin: number;
  priceRangeMax: number;
  price: number;
  wholesalePrice?: number;
  manufacturingCost?: number;
  moq: number;
  stock: number;
  inStock: boolean;
  published: boolean;
  moderated: boolean;
  status: "draft" | "published" | "out_of_stock" | "queued_offline";
  dataOrigin: "live_gemini" | "simulated_seed";
  createdAt: string;
  updatedAt: string;
  views: number;
  inquiriesCount: number;
  voiceTranscript?: string;
  sourceLanguage?: LanguageCode;
  pricingReason?: string;
  isOwnProduct?: boolean;
}

export interface ComparableMarketItem {
  id: string;
  title: string;
  category: CraftCategory;
  origin: string;
  materialKeywords: string[];
  laborHours: number;
  price: number;
  channel: string;
  demandTrendPct: number;
  datasetTag: "SIMULATED_SEED_DATA";
}

export interface PricingResponse {
  suggestedPrice: number;
  fairRangeMin: number;
  fairRangeMax: number;
  trendAdjustmentPct: number;
  baseFloorCost: number;
  marginPct: number;
  breakdown: {
    rawMaterial: number;
    labor: number;
    packaging: number;
    transport: number;
    fairMargin: number;
  };
  bulkTiers: Array<{ minQty: number; unitPrice: number; discountPct: number }>;
  comparables: Array<ComparableMarketItem & { similarityScore: number }>;
  reasonText: string;
  datasetLabel: "SIMULATED_SEED_DATA";
  aiReasoningUsed: boolean;
}

export interface QuotationEvent {
  at: string;
  actor: "buyer" | "seller";
  action: string;
  pricePerUnit?: number;
  note?: string;
}

export interface BuyerInquiry {
  id: string;
  productId: string;
  productTitle: string;
  productImage: string;
  artisanId: string;
  artisanName: string;
  buyerId?: string;
  buyerName: string;
  organization: string;
  buyerType: "b2b_retailer" | "exporter" | "government_gem" | "boutique";
  quantity: number;
  offeredPricePerUnit: number;
  counterPricePerUnit?: number;
  deliveryLocation?: string;
  requiredByDate?: string;
  productionTimelineDays?: number;
  message: string;
  status: "new" | "countered" | "accepted" | "declined";
  artisanResponse?: string;
  history: QuotationEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface MarketplaceOrder {
  id: string;
  orderNumber: string;
  inquiryId?: string;
  productId: string;
  productTitle: string;
  productImage: string;
  artisanId: string;
  artisanName: string;
  buyerId?: string;
  buyerOrganization: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  deliveryLocation: string;
  status: "confirmed" | "in_production" | "shipped" | "completed";
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  artisanId: string;
  artisanName: string;
  buyerId?: string;
  buyerOrg: string;
  productId?: string;
  productTitle?: string;
  senderRole: "buyer" | "seller";
  senderName: string;
  text: string;
  language: LanguageCode;
  translatedText?: string;
  translatedLang?: LanguageCode;
  read?: boolean;
  createdAt: string;
}

export interface ArtisanNotification {
  id: string;
  artisanId: string;
  type: "inquiry" | "order" | "tip" | "sync";
  titleKey: string;
  messages: Record<LanguageCode, string>;
  read: boolean;
  createdAt: string;
}

export interface CatalogOutput {
  detectedLanguage: LanguageCode;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  bulletsEn: string[];
  bulletsHi: string[];
  tags: string[];
  category: CraftCategory;
  materials: string[];
  color?: string;
  hsnCode: string;
  gemCategory: string;
  artisanConfirmText: string;
}

export interface ImageAnalysisOutput {
  qualityScoreLabel: "good" | "needs_light" | "needs_centering" | "busy_background";
  detectedCraft: CraftCategory;
  lightingFeedback: string;
  framingFeedback: string;
  backgroundFeedback: string;
  recommendedBackdrop: BackdropStyle;
  spokenTip: string;
  materialNotes: string;
}

export interface BuyerSearchResult {
  query: string;
  interpretedIntent: string;
  suggestedCategory: CraftCategory | "all";
  suggestedMaxPrice?: number;
  suggestedMinQty?: number;
  matchedProductIds: string[];
  aiUsed: boolean;
}

export interface AIJob {
  id: string;
  type: "image_analysis" | "transcribe" | "catalog" | "pricing" | "tts" | "search" | "translate";
  status: "queued" | "processing" | "completed" | "failed";
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BootstrapPayload {
  artisans: Artisan[];
  buyerProfile: BuyerProfile;
  products: Product[];
  inquiries: BuyerInquiry[];
  orders: MarketplaceOrder[];
  sentInquiries?: BuyerInquiry[];
  sentOrders?: MarketplaceOrder[];
  messages: ChatMessage[];
  sentMessages?: ChatMessage[];
  savedProductIds: string[];
  savedArtisanIds: string[];
  notifications: ArtisanNotification[];
  geminiConfigured: boolean;
  datasetNotice: string;
}

export interface AdminMetrics {
  totalArtisans: number;
  verifiedArtisans: number;
  publishedListings: number;
  totalInventoryValue: number;
  totalInquiries: number;
  totalOrders: number;
  estimatedMonthlyOrders: number;
  avgPriceUpliftPct: number;
  gemReadyListings: number;
  newsletterSubscribers: number;
  clusterBreakdown: Array<{
    cluster: string;
    state: string;
    artisans: number;
    listings: number;
    revenue: number;
  }>;
  categoryBreakdown: Array<{
    category: CraftCategory;
    count: number;
    avgPrice: number;
  }>;
  simulatedNote: string;
}
