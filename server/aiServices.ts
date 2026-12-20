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
  mr: "Marathi",
  bn: "Bengali",
  ta: "Tamil",
};

const TTS_LOCALES: Record<LanguageCode, string> = {
  en: "en-IN",
  hi: "hi-IN",
  gu: "gu-IN",
  mr: "mr-IN",
  bn: "bn-IN",
  ta: "ta-IN",
};

const VALID_CATEGORIES = new Set<CraftCategory>([
  "textile",
  "pottery",
  "metalwork",
  "wood",
  "jewelry",
]);
const VALID_BACKDROPS = new Set<BackdropStyle>(["white", "stone", "linen", "ice"]);
const VALID_LANGUAGES = new Set<LanguageCode>(["en", "hi", "gu", "mr", "bn", "ta"]);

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

Generate a professional B2B craft listing in crisp English and clear natural Hindi using ONLY extracted facts (never invent GI certifications or unstated guarantees). Include an accurate 4-digit Indian HSN code, color, materials, and one short warm confirmation sentence in ${langName}.`,
  });

  const interaction = await ai.interactions.create({
    model: "gemini-helium",
    system_instruction:
      "You are an Indian handicraft cataloging specialist turning short regional voice notes into SEO-ready bilingual B2B marketplace listings.",
    input: contentBlocks,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          detectedLanguage: { type: "string", enum: ["en", "hi", "gu", "mr", "bn", "ta"] },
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

export async function suggestDynamicPrice(params: {
  title: string;
  description: string;
  category: CraftCategory;
  materials: string[];
  rawMaterialCost: number;
  laborHours: number;
  hourlyLaborRate: number;
  packagingCost: number;
  transportCost?: number;
  desiredMarginPct?: number;
  language: LanguageCode;
}): Promise<PricingResponse> {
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

  const rawMaterial = Math.max(0, Math.round(params.rawMaterialCost));
  const labor = Math.max(0, Math.round(params.laborHours * params.hourlyLaborRate));
  const packaging = Math.max(0, Math.round(params.packagingCost));
  const transport = Math.max(0, Math.round(params.transportCost || 0));
  const baseFloorCost = rawMaterial + labor + packaging + transport;

  const weightSum = scored.reduce((s, c) => s + c.similarityScore, 0) || 1;
  const comparableAvg = scored.reduce((s, c) => s + c.price * c.similarityScore, 0) / weightSum;
  const trendAdjustmentPct = Math.round(
    scored.reduce((s, c) => s + c.demandTrendPct * c.similarityScore, 0) / weightSum
  );

  const targetMarginRatio = 1 + Math.max(15, Math.min(80, params.desiredMarginPct || 38)) / 100;
  const costPlusTarget = Math.round(baseFloorCost * targetMarginRatio);
  const marketAnchor = Math.round(comparableAvg * (1 + trendAdjustmentPct / 200));

  const blendedPrice = Math.round((costPlusTarget * 0.5 + marketAnchor * 0.5) / 10) * 10;
  const suggestedPrice = Math.max(Math.round((baseFloorCost * 1.2) / 10) * 10, blendedPrice);

  const fairRangeMin = Math.max(
    Math.round((baseFloorCost * 1.12) / 10) * 10,
    Math.round((suggestedPrice * 0.88) / 10) * 10
  );
  const fairRangeMax = Math.round((suggestedPrice * 1.14) / 10) * 10;
  const fairMargin = Math.max(0, suggestedPrice - baseFloorCost);
  const marginPct = baseFloorCost > 0 ? Math.round((fairMargin / baseFloorCost) * 100) : 0;

  const bulkTiers = [
    { minQty: 10, discountPct: 6, unitPrice: Math.round((suggestedPrice * 0.94) / 10) * 10 },
    { minQty: 25, discountPct: 11, unitPrice: Math.max(Math.round(baseFloorCost * 1.1), Math.round((suggestedPrice * 0.89) / 10) * 10) },
    { minQty: 100, discountPct: 16, unitPrice: Math.max(Math.round(baseFloorCost * 1.08), Math.round((suggestedPrice * 0.84) / 10) * 10) },
  ];

  let reasonText = buildLocalReason(params.language, fairRangeMin, fairRangeMax, suggestedPrice, trendAdjustmentPct);
  let aiReasoningUsed = false;

  if (isGeminiConfigured()) {
    try {
      const langName = LANGUAGE_NAMES[params.language] || "English";
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction:
          "You explain craft pricing warmly in 2 short, plain sentences for an artisan. No jargon, no markdown. Clearly note that comparables are illustrative estimates.",
        input: `Product: ${params.title}. Cost floor: ₹${baseFloorCost}. Suggested price: ₹${suggestedPrice}. Illustrative comparable range: ₹${fairRangeMin}–₹${fairRangeMax}. Estimated demand trend: +${trendAdjustmentPct}%. Write strictly in simple ${langName}.`,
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
    breakdown: { rawMaterial, labor, packaging, transport, fairMargin },
    bulkTiers,
    comparables: scored,
    reasonText,
    datasetLabel: "SIMULATED_SEED_DATA",
    aiReasoningUsed,
  };
}

function buildLocalReason(lang: LanguageCode, min: number, max: number, suggested: number, trend: number): string {
  const fmt = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  switch (lang) {
    case "hi":
      return `अनुमानित संदर्भ डेटा के अनुसार ऐसी वस्तुएँ ${fmt(min)} से ${fmt(max)} के बीच बिकती हैं। आपकी लागत और +${trend}% मांग को देखते हुए ${fmt(suggested)} उचित कीमत है।`;
    case "gu":
      return `સંદર્ભ ડેટા મુજબ આ પ્રકારની વસ્તુઓ ${fmt(min)} થી ${fmt(max)} વચ્ચે વેચાય છે. તમારો ખર્ચ અને +${trend}% માંગ જોતાં ${fmt(suggested)} યોગ્ય ભાવ છે.`;
    case "mr":
      return `संदर्भ डेटानुसार अशा वस्तू ${fmt(min)} ते ${fmt(max)} दरम्यान विकल्या जातात. तुमचा खर्च आणि +${trend}% मागणी लक्षात घेता ${fmt(suggested)} योग्य किंमत आहे.`;
    case "bn":
      return `রেফারেন্স ডেটা অনুযায়ী এ ধরনের পণ্য ${fmt(min)} থেকে ${fmt(max)} এর মধ্যে বিক্রি হয়। আপনার খরচ ও +${trend}% চাহিদা ধরে ${fmt(suggested)} ন্যায্য দাম।`;
    case "ta":
      return `குறிப்பு தரவின் படி இதுபோன்ற பொருட்கள் ${fmt(min)} முதல் ${fmt(max)} வரை விற்கப்படுகின்றன. உங்கள் செலவு மற்றும் +${trend}% தேவையை கருதி ${fmt(suggested)} சரியான விலை.`;
    default:
      return `Based on illustrative reference comparables, similar items range between ${fmt(min)} and ${fmt(max)}. With your costs and +${trend}% demand estimate, ${fmt(suggested)} protects a fair margin.`;
  }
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
