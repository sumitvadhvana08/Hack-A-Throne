import { ai, audioAi, isGeminiConfigured } from "./gemini.ts";
import { db } from "./store.ts";
import type {
  BackdropStyle,
  BuyerSearchResult,
  CatalogOutput,
  CraftCategory,
  ImageAnalysisOutput,
  LanguageCode,
  PricingResponse,
} from "../src/types/index.ts";

const LANGUAGE_NAMES: Record<LanguageCode, string> = {
  en: "English",
  hi: "Hindi",
  gu: "Gujarati",
};

const TTS_LOCALES: Record<LanguageCode, string> = {
  en: "en-IN",
  hi: "hi-IN",
  gu: "gu-IN",
};

const VALID_CATEGORIES = new Set<CraftCategory>([
  "textile",
  "pottery",
  "metalwork",
  "wood",
  "jewelry",
]);
const VALID_BACKDROPS = new Set<BackdropStyle>(["white", "stone", "linen", "ice"]);
const VALID_LANGUAGES = new Set<LanguageCode>(["en", "hi", "gu"]);

function stripDataUrlPrefix(base64OrDataUrl: string): { data: string; mimeType?: string } {
  const match = base64OrDataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (match) return { mimeType: match[1], data: match[2] };
  return { data: base64OrDataUrl };
}

function safeJsonParse<T>(raw: string | undefined, context: string): T {
  if (!raw) throw new Error(`Empty response received from Gemini for ${context}.`);
  const trimmed = raw.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(trimmed) as T;
}

export async function analyzeProductImage(params: {
  imageBase64: string;
  mimeType?: string;
  categoryHint?: string;
  language: LanguageCode;
}): Promise<ImageAnalysisOutput> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_API_KEY is not configured. Check Settings > Secrets to enable live Gemini image coaching.");
  }

  const parsed = stripDataUrlPrefix(params.imageBase64);
  const mime = params.mimeType || parsed.mimeType || "image/jpeg";
  const langName = LANGUAGE_NAMES[params.language] || "English";

  const interaction = await ai.interactions.create({
    model: "gemini-helium",
    system_instruction:
      "You are a friendly virtual studio photographer helping rural artisans photograph handicrafts on mobile phones. Keep advice short, warm, concrete, and actionable.",
    input: [
      { type: "image", mime_type: mime, data: parsed.data },
      {
        type: "text",
        text: `Inspect this handicraft photo (category hint: ${params.categoryHint || "auto"}).
Return JSON evaluating lighting, framing, background clutter, detected craft type, and one recommended studio backdrop (white, stone, linen, or ice).
Write lightingFeedback, framingFeedback, backgroundFeedback, spokenTip, and materialNotes in simple ${langName}.`,
      },
    ],
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          qualityScoreLabel: { type: "string", enum: ["good", "needs_light", "needs_centering", "busy_background"] },
          detectedCraft: { type: "string", enum: ["textile", "pottery", "metalwork", "wood", "jewelry"] },
          lightingFeedback: { type: "string" },
          framingFeedback: { type: "string" },
          backgroundFeedback: { type: "string" },
          recommendedBackdrop: { type: "string", enum: ["white", "stone", "linen", "ice"] },
          spokenTip: { type: "string" },
          materialNotes: { type: "string" },
        },
        required: [
          "qualityScoreLabel",
          "detectedCraft",
          "lightingFeedback",
          "framingFeedback",
          "backgroundFeedback",
          "recommendedBackdrop",
          "spokenTip",
          "materialNotes",
        ],
      },
    },
    generation_config: { thinking_level: "low" },
    store: false,
  });

  const out = safeJsonParse<ImageAnalysisOutput>(interaction.output_text, "image analysis");
  return {
    ...out,
    detectedCraft: VALID_CATEGORIES.has(out.detectedCraft) ? out.detectedCraft : "textile",
    recommendedBackdrop: VALID_BACKDROPS.has(out.recommendedBackdrop) ? out.recommendedBackdrop : "white",
  };
}

export async function transcribeVoiceNote(params: {
  audioBase64: string;
  mimeType?: string;
  languageHint?: LanguageCode;
}): Promise<{ transcript: string; detectedLanguage: LanguageCode }> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_API_KEY is not configured. Check Settings > Secrets to enable live Gemini transcription.");
  }

  const parsed = stripDataUrlPrefix(params.audioBase64);
  const mime = params.mimeType || parsed.mimeType || "audio/webm";
  const hint = params.languageHint ? LANGUAGE_NAMES[params.languageHint] : "Indian regional language";

  const interaction = await audioAi.interactions.create({
    model: "gemini-3.5-transcribe",
    input: [
      { type: "audio", data: parsed.data, mime_type: mime },
      {
        type: "text",
        text: `Transcribe this artisan product voice note verbatim in the spoken script (likely ${hint}). Return only the spoken words.`,
      },
    ],
    store: false,
  });

  const transcript = (interaction.output_text || "").trim();
  if (!transcript) {
    throw new Error("Could not detect clear speech in the recording. Please speak closer to the mic.");
  }

  return {
    transcript,
    detectedLanguage: params.languageHint && VALID_LANGUAGES.has(params.languageHint) ? params.languageHint : "hi",
  };
}

export async function generateBilingualCatalog(params: {
  transcript: string;
  sourceLanguage: LanguageCode;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<CatalogOutput> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_API_KEY is not configured. Check Settings > Secrets to enable live Gemini cataloging.");
  }

  const langName = LANGUAGE_NAMES[params.sourceLanguage] || "Hindi";
  const contentBlocks: Array<
    | { type: "text"; text: string }
    | { type: "image"; mime_type: string; data: string }
  > = [];

  if (params.imageBase64 && params.imageBase64.length > 50) {
    const parsed = stripDataUrlPrefix(params.imageBase64);
    contentBlocks.push({
      type: "image",
      mime_type: params.imageMimeType || parsed.mimeType || "image/jpeg",
      data: parsed.data,
    });
  }

  contentBlocks.push({
    type: "text",
    text: `Artisan voice note (${langName}): "${params.transcript}"

Generate a professional B2B craft listing in crisp English and clear natural Hindi.
STRICT HONESTY RULES:
- Use ONLY facts explicitly mentioned by the artisan or clearly visible in the image.
- NEVER invent GI certifications, government approvals, dimensions, weights, materials, or manufacturing techniques that were not provided.
- If dimensions or weight were not stated, omit them (leave empty string).
- Return an accurate 4-digit Indian HSN code, color (only if stated/visible), materials list, technique (only if stated), and one short warm confirmation sentence in ${langName}.`,
  });

  const interaction = await ai.interactions.create({
    model: "gemini-helium",
    system_instruction:
      "You are an Indian handicraft cataloging specialist turning short regional voice notes into accurate, SEO-ready bilingual B2B marketplace listings without fabricating any specifications.",
    input: contentBlocks,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          detectedLanguage: { type: "string", enum: ["en", "hi", "gu"] },
          titleEn: { type: "string" },
          titleHi: { type: "string" },
          descriptionEn: { type: "string" },
          descriptionHi: { type: "string" },
          bulletsEn: { type: "array", items: { type: "string" } },
          bulletsHi: { type: "array", items: { type: "string" } },
          tags: { type: "array", items: { type: "string" } },
          category: { type: "string", enum: ["textile", "pottery", "metalwork", "wood", "jewelry"] },
          materials: { type: "array", items: { type: "string" } },
          color: { type: "string" },
          dimensions: { type: "string" },
          technique: { type: "string" },
          hsnCode: { type: "string" },
          gemCategory: { type: "string" },
          artisanConfirmText: { type: "string" },
        },
        required: [
          "detectedLanguage",
          "titleEn",
          "titleHi",
          "descriptionEn",
          "descriptionHi",
          "bulletsEn",
          "bulletsHi",
          "tags",
          "category",
          "materials",
          "hsnCode",
          "gemCategory",
          "artisanConfirmText",
        ],
      },
    },
    generation_config: { thinking_level: "low" },
    store: false,
  });

  const out = safeJsonParse<CatalogOutput>(interaction.output_text, "bilingual cataloging");
  return {
    ...out,
    detectedLanguage: VALID_LANGUAGES.has(out.detectedLanguage) ? out.detectedLanguage : params.sourceLanguage,
    category: VALID_CATEGORIES.has(out.category) ? out.category : "textile",
    bulletsEn: (out.bulletsEn || []).slice(0, 5),
    bulletsHi: (out.bulletsHi || []).slice(0, 5),
    tags: (out.tags || []).slice(0, 8),
    materials: (out.materials || []).slice(0, 6),
  };
}

export interface ExtendedPricingResponse extends PricingResponse {
  manufacturingCost: number;
  estimatedProfit: number;
  wholesalePrice: number;
  desiredMarginPct: number;
  moq: number;
  costPlusPrice: number;
  marketAnchorPrice: number;
}

export async function suggestDynamicPrice(params: {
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
}): Promise<ExtendedPricingResponse> {
  const comparablesRaw = db.getComparables();
  const queryText = `${params.title} ${params.description} ${params.materials.join(" ")}`.toLowerCase();

  const scored = comparablesRaw
    .map((item) => {
      const catScore = item.category === params.category ? 0.55 : 0.08;
      const matches = item.materialKeywords.filter((kw) => queryText.includes(kw.toLowerCase())).length;
      const kwScore = Math.min(0.3, (matches / Math.max(2, item.materialKeywords.length)) * 0.35);
      const laborDiff = Math.abs(item.laborHours - params.laborHours);
      const laborScore = Math.max(0, 0.15 - (laborDiff / Math.max(20, params.laborHours)) * 0.15);
      return { ...item, similarityScore: Number(Math.min(0.99, catScore + kwScore + laborScore).toFixed(2)) };
    })
    .sort((a, b) => b.similarityScore - a.similarityScore)
    .slice(0, 3);

  const rawMaterial = Math.max(0, Math.round(Number(params.rawMaterialCost) || 0));
  const labor = Math.max(0, Math.round((Number(params.laborHours) || 0) * (Number(params.hourlyLaborRate) || 0)));
  const manufacturingCost = Math.max(0, Math.round(Number(params.manufacturingCost) || 0));
  const packaging = Math.max(0, Math.round(Number(params.packagingCost) || 0));
  const transport = Math.max(0, Math.round(Number(params.transportCost) || 0));
  const moq = Math.max(1, Math.round(Number(params.moq) || 5));
  const desiredMarginPct = Math.max(0, Math.min(150, Number(params.desiredMarginPct ?? 35)));

  const baseFloorCost = rawMaterial + labor + manufacturingCost + packaging + transport;

  const weightSum = scored.reduce((s, c) => s + c.similarityScore, 0) || 1;
  const comparableAvg = scored.reduce((s, c) => s + c.price * c.similarityScore, 0) / weightSum;
  const trendAdjustmentPct = Math.round(
    scored.reduce((s, c) => s + c.demandTrendPct * c.similarityScore, 0) / weightSum
  );

  // Transparent cost-plus calculation respecting artisan's desired margin
  const costPlusPrice = Math.round((baseFloorCost * (1 + desiredMarginPct / 100)) / 10) * 10;
  // Market anchor from illustrative reference items (only blended when cost is non-zero)
  const marketAnchorPrice = Math.round((comparableAvg * (1 + trendAdjustmentPct / 200)) / 10) * 10;

  const rawSuggested =
    baseFloorCost > 0
      ? Math.round((costPlusPrice * 0.65 + marketAnchorPrice * 0.35) / 10) * 10
      : marketAnchorPrice;

  // Never suggest below cost floor + 10%
  const suggestedPrice = Math.max(Math.round((baseFloorCost * 1.1) / 10) * 10, rawSuggested);

  const fairRangeMin = Math.max(
    Math.round((baseFloorCost * 1.08) / 10) * 10,
    Math.round((suggestedPrice * 0.9) / 10) * 10
  );
  const fairRangeMax = Math.round((suggestedPrice * 1.15) / 10) * 10;
  const estimatedProfit = Math.max(0, suggestedPrice - baseFloorCost);
  const marginPct = suggestedPrice > 0 ? Math.round((estimatedProfit / suggestedPrice) * 100) : 0;

  // Wholesale price based on MOQ tier, protected above cost floor + 5%
  const wholesaleDiscount = moq >= 50 ? 0.14 : moq >= 20 ? 0.11 : moq >= 10 ? 0.08 : 0.06;
  const wholesalePrice = Math.max(
    Math.round((baseFloorCost * 1.05) / 10) * 10,
    Math.round((suggestedPrice * (1 - wholesaleDiscount)) / 10) * 10
  );

  const tierMin1 = Math.max(moq, 10);
  const tierMin2 = Math.max(tierMin1 + 15, 25);
  const tierMin3 = Math.max(tierMin2 + 25, 50);

  const bulkTiers = [
    {
      minQty: tierMin1,
      discountPct: 6,
      unitPrice: Math.max(Math.round((baseFloorCost * 1.06) / 10) * 10, Math.round((suggestedPrice * 0.94) / 10) * 10),
    },
    {
      minQty: tierMin2,
      discountPct: 11,
      unitPrice: Math.max(Math.round((baseFloorCost * 1.04) / 10) * 10, Math.round((suggestedPrice * 0.89) / 10) * 10),
    },
    {
      minQty: tierMin3,
      discountPct: 16,
      unitPrice: Math.max(Math.round((baseFloorCost * 1.02) / 10) * 10, Math.round((suggestedPrice * 0.84) / 10) * 10),
    },
  ];

  let reasonText = buildLocalReason(
    params.language,
    baseFloorCost,
    desiredMarginPct,
    fairRangeMin,
    fairRangeMax,
    suggestedPrice,
    wholesalePrice,
    trendAdjustmentPct
  );
  let aiReasoningUsed = false;

  if (isGeminiConfigured()) {
    try {
      const langName = LANGUAGE_NAMES[params.language] || "English";
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction:
          "You explain craft pricing warmly in 2 short, plain sentences for an artisan. No jargon, no markdown. Clearly note that comparables are illustrative estimates.",
        input: `Product: ${params.title}. Total production cost: ₹${baseFloorCost} (materials ₹${rawMaterial}, labour ₹${labor}, manufacturing ₹${manufacturingCost}, pack ₹${packaging}, transport ₹${transport}). Target markup: ${desiredMarginPct}%. Cost-plus: ₹${costPlusPrice}. Suggested retail: ₹${suggestedPrice}. Wholesale (MOQ ${moq}): ₹${wholesalePrice}. Illustrative comparable range: ₹${fairRangeMin}–₹${fairRangeMax}. Estimated demand trend: +${trendAdjustmentPct}%. Write strictly in simple ${langName}.`,
        generation_config: { thinking_level: "minimal" },
        store: false,
      });
      if (interaction.output_text?.trim()) {
        reasonText = interaction.output_text.trim();
        aiReasoningUsed = true;
      }
    } catch (err) {
      console.warn("[pricing] Falling back to localized reason:", err);
    }
  }

  return {
    suggestedPrice,
    fairRangeMin,
    fairRangeMax,
    trendAdjustmentPct,
    baseFloorCost,
    marginPct,
    manufacturingCost,
    estimatedProfit,
    wholesalePrice,
    desiredMarginPct,
    moq,
    costPlusPrice,
    marketAnchorPrice,
    breakdown: { rawMaterial, labor, packaging, transport, fairMargin: estimatedProfit },
    bulkTiers,
    comparables: scored,
    reasonText,
    datasetLabel: "SIMULATED_SEED_DATA",
    aiReasoningUsed,
  };
}

function buildLocalReason(
  lang: LanguageCode,
  totalCost: number,
  targetMargin: number,
  min: number,
  max: number,
  suggested: number,
  wholesale: number,
  trend: number
): string {
  const fmt = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  switch (lang) {
    case "hi":
      return `आपकी कुल लागत ${fmt(totalCost)} और ${targetMargin}% लक्ष्य मुनाफे को +${trend}% अनुमानित मांग व संदर्भ भाव (${fmt(min)}–${fmt(max)}) के साथ मिलाकर ${fmt(suggested)} उचित बिक्री कीमत और ${fmt(wholesale)} थोक कीमत निकाली गई है।`;
    case "gu":
      return `તમારો કુલ ખર્ચ ${fmt(totalCost)} અને ${targetMargin}% નફાના લક્ષ્યને +${trend}% અંદાજિત માંગ અને સંદર્ભ ભાવ (${fmt(min)}–${fmt(max)}) સાથે મેળવીને ${fmt(suggested)} વેચાણ ભાવ અને ${fmt(wholesale)} જથ્થાબંધ ભાવ ગણાયો છે.`;
    default:
      return `Combining your total production cost (${fmt(totalCost)}) + ${targetMargin}% target markup with illustrative market reference items (${fmt(min)}–${fmt(max)}, +${trend}% demand estimate) yields ${fmt(suggested)} retail and ${fmt(wholesale)} wholesale.`;
  }
}

export async function enhanceImageStudioRequest(params: {
  imageBase64: string;
  categoryHint?: CraftCategory;
  language: LanguageCode;
}): Promise<{
  aiVisionAvailable: boolean;
  externalBgRemovalConfigured: boolean;
  mode: "gemini_vision_plus_on_device" | "on_device_only";
  message: string;
  analysis?: ImageAnalysisOutput;
}> {
  if (!isGeminiConfigured()) {
    return {
      aiVisionAvailable: false,
      externalBgRemovalConfigured: false,
      mode: "on_device_only",
      message:
        params.language === "hi"
          ? "सर्वर पर बाहरी AI बैकग्राउंड-रिमूवल सेवा कॉन्फ़िगर नहीं है। ऑन-डिवाइस कैनवास एन्हांसमेंट सक्रिय है जो मूल उत्पाद के रंग और डिज़ाइन को सुरक्षित रखता है।"
          : params.language === "gu"
            ? "સર્વર પર બાહ્ય AI બેકગ્રાઉન્ડ-રિમૂવલ API ઉપલબ્ધ નથી. ઓન-ડિવાઇસ કેનવાસ એડિટિંગ સક્રિય છે જે મૂળ ડિઝાઇન સુરક્ષિત રાખે છે."
            : "External AI background-removal API (GEMINI_API_KEY / rembg) is not configured on this server. Using on-device canvas enhancement to clean edges and tune lighting without altering your real product.",
    };
  }

  const analysis = await analyzeProductImage({
    imageBase64: params.imageBase64,
    categoryHint: params.categoryHint,
    language: params.language,
  });

  return {
    aiVisionAvailable: true,
    externalBgRemovalConfigured: false,
    mode: "gemini_vision_plus_on_device",
    message: analysis.spokenTip,
    analysis,
  };
}

export async function runBuyerAISearch(query: string): Promise<BuyerSearchResult> {
  const products = db.getProducts({ publishedOnly: true });
  const qLower = query.trim().toLowerCase();

  // Deterministic smart fallback matcher
  const fallbackMatch = () => {
    const tokens = qLower.split(/\s+/).filter((t) => t.length > 2);
    const matches = products.filter((p) => {
      const hay = `${p.titleEn} ${p.titleHi} ${p.descriptionEn} ${p.category} ${p.cluster} ${p.state} ${p.materials.join(" ")} ${p.tags.join(" ")}`.toLowerCase();
      return tokens.some((tok) => hay.includes(tok));
    });
    return {
      query,
      interpretedIntent: matches.length
        ? `Matched ${matches.length} craft listing${matches.length > 1 ? "s" : ""} for "${query}"`
        : `No direct match found — showing all crafts for "${query}"`,
      suggestedCategory: "all" as const,
      matchedProductIds: (matches.length ? matches : products).map((p) => p.id),
      aiUsed: false,
    };
  };

  if (!isGeminiConfigured() || !qLower) return fallbackMatch();

  try {
    const compactCatalog = products.map((p) => ({
      id: p.id,
      title: p.titleEn,
      category: p.category,
      state: p.state,
      price: p.price,
      moq: p.moq,
      materials: p.materials,
      tags: p.tags,
    }));

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      system_instruction:
        "You are a B2B Indian handicraft sourcing assistant. Match the buyer's natural-language query against the provided catalog JSON strictly using real catalog IDs.",
      input: `Query: "${query}"\nCatalog: ${JSON.stringify(compactCatalog)}\nReturn JSON with interpretedIntent (1 short sentence), suggestedCategory, and matchedProductIds ranked by relevance.`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            interpretedIntent: { type: "string" },
            suggestedCategory: { type: "string", enum: ["all", "textile", "pottery", "metalwork", "wood", "jewelry"] },
            matchedProductIds: { type: "array", items: { type: "string" } },
          },
          required: ["interpretedIntent", "suggestedCategory", "matchedProductIds"],
        },
      },
      generation_config: { thinking_level: "minimal" },
      store: false,
    });

    const parsed = safeJsonParse<{
      interpretedIntent: string;
      suggestedCategory: CraftCategory | "all";
      matchedProductIds: string[];
    }>(interaction.output_text, "buyer search");

    const validIds = new Set(products.map((p) => p.id));
    const filtered = (parsed.matchedProductIds || []).filter((id) => validIds.has(id));

    return {
      query,
      interpretedIntent: parsed.interpretedIntent,
      suggestedCategory: parsed.suggestedCategory || "all",
      matchedProductIds: filtered.length ? filtered : fallbackMatch().matchedProductIds,
      aiUsed: true,
    };
  } catch (err) {
    console.warn("[buyer-search] Fallback triggered:", err);
    return fallbackMatch();
  }
}

export async function translateMessage(params: {
  text: string;
  targetLanguage: LanguageCode;
}): Promise<{ translatedText: string; targetLanguage: LanguageCode }> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_API_KEY is not configured for live message translation.");
  }
  const langName = LANGUAGE_NAMES[params.targetLanguage] || "English";
  const interaction = await ai.interactions.create({
    model: "gemini-helium",
    system_instruction:
      "Translate this short B2B buyer-artisan message accurately and warmly. Return only the translated sentence.",
    input: `Translate into natural ${langName}: "${params.text}"`,
    generation_config: { thinking_level: "minimal" },
    store: false,
  });

  const out = (interaction.output_text || "").trim();
  if (!out) throw new Error("Empty translation returned.");
  return { translatedText: out, targetLanguage: params.targetLanguage };
}

export async function synthesizeSpeech(params: {
  text: string;
  language: LanguageCode;
}): Promise<{ audioBase64: string; mimeType: string }> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_API_KEY is not configured for server-side voice synthesis.");
  }
  const locale = TTS_LOCALES[params.language] || "en-IN";
  const interaction = await audioAi.interactions.create({
    model: "gemini-3.8-flash-lite-tts",
    input: [
      {
        type: "text",
        text: params.text.slice(0, 600),
        annotations: [{ type: "speech_metadata", style: "Warm, clear, reassuring guide" }],
      },
    ],
    response_format: { type: "audio" },
    generation_config: { speech_config: [{ language: locale, voice: "Kore" }] },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) throw new Error("No audio data returned by Gemini TTS.");
  return { audioBase64: audio.data, mimeType: audio.mime_type || "audio/wav" };
}
