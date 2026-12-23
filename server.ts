import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer } from "vite";
import { isGeminiConfigured } from "./server/gemini.ts";
import {
  analyzeProductImage,
  enhanceImageStudioRequest,
  generateBilingualCatalog,
  runBuyerAISearch,
  suggestDynamicPrice,
  synthesizeSpeech,
  transcribeVoiceNote,
  translateMessage,
} from "./server/aiServices.ts";
import { db } from "./server/store.ts";
import type {
  Artisan,
  BuyerInquiry,
  BuyerProfile,
  ChatMessage,
  CraftCategory,
  LanguageCode,
  MarketplaceOrder,
  Product,
} from "./src/types/index.ts";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxPerMin = 60): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (bucket.count >= maxPerMin) return false;
  bucket.count += 1;
  return true;
}

app.use(express.json({ limit: "15mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "kalasetu-api", geminiConfigured: isGeminiConfigured() });
});

app.get("/api/bootstrap", (_req, res) => {
  res.json({
    artisans: db.getArtisans(),
    buyerProfile: db.getBuyerProfile(),
    products: db.getProducts(),
    inquiries: db.getInquiries(),
    orders: db.getOrders(),
    messages: db.getMessages(),
    savedProductIds: db.getSavedProductIds(),
    savedArtisanIds: db.getSavedArtisanIds(),
    notifications: db.getNotifications(),
    geminiConfigured: isGeminiConfigured(),
    datasetNotice:
      "Illustrative demo data powers initial profiles, quotations, orders, and pricing estimates. Live Gemini AI runs server-side when GEMINI_API_KEY is configured.",
  });
});

app.post("/api/auth/otp-demo", (req, res) => {
  const { phone, preferredLanguage } = req.body as { phone?: string; preferredLanguage?: LanguageCode };
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.length < 10) {
    return res.status(400).json({ error: "Please enter a valid 10-digit mobile number." });
  }
  return res.json({
    simulated: true,
    demoOtp: "1234",
    message: "Simulated OTP for demo: enter 1234 to continue.",
    artisan: {
      ...db.getArtisans()[0],
      preferredLanguage: preferredLanguage || "hi",
      phoneMasked: `+91 ${digits.slice(0, 2)}•••• ${digits.slice(-4)}`,
    },
  });
});

app.patch("/api/artisans/:id", (req, res) => {
  const body = req.body as Partial<Artisan>;
  const safePatch: Partial<Artisan> = {};
  if (typeof body.name === "string" && body.name.trim()) safePatch.name = body.name.trim();
  if (typeof body.businessName === "string") safePatch.businessName = body.businessName.trim();
  if (typeof body.cluster === "string" && body.cluster.trim()) safePatch.cluster = body.cluster.trim();
  if (typeof body.state === "string" && body.state.trim()) safePatch.state = body.state.trim();
  if (typeof body.craftFocus === "string") safePatch.craftFocus = body.craftFocus;
  if (typeof body.contactPhone === "string") safePatch.contactPhone = body.contactPhone.trim();
  if (body.preferredLanguage === "en" || body.preferredLanguage === "hi" || body.preferredLanguage === "gu") {
    safePatch.preferredLanguage = body.preferredLanguage;
  }
  if (typeof body.productionCapacity === "string") safePatch.productionCapacity = body.productionCapacity.trim();
  if (body.yearsOfExperience !== undefined && Number.isFinite(Number(body.yearsOfExperience))) {
    safePatch.yearsOfExperience = Math.max(0, Math.min(90, Math.round(Number(body.yearsOfExperience))));
  }
  if (typeof body.productsManufactured === "string") safePatch.productsManufactured = body.productsManufactured.trim();
  if (typeof body.certifications === "string") safePatch.certifications = body.certifications.trim();
  if (typeof body.bio === "string") safePatch.bio = body.bio.trim();
  if (typeof body.avatarUrl === "string" && body.avatarUrl.trim()) safePatch.avatarUrl = body.avatarUrl.trim();
  // Keep admin console moderation updates working
  if (typeof body.verifiedStatus === "string") safePatch.verifiedStatus = body.verifiedStatus;
  if (typeof body.verifiedGI === "boolean") safePatch.verifiedGI = body.verifiedGI;

  const updated = db.updateArtisan(req.params.id, safePatch);
  if (!updated) return res.status(404).json({ error: "Artisan not found." });
  return res.json({ artisan: updated });
});

app.patch("/api/buyer/profile", (req, res) => {
  const updated = db.updateBuyerProfile(req.body as Partial<BuyerProfile>);
  return res.json({ buyerProfile: updated });
});

app.post("/api/buyer/saved/products/:id", (req, res) => {
  return res.json({ savedProductIds: db.toggleSavedProduct(req.params.id) });
});

app.post("/api/buyer/saved/artisans/:id", (req, res) => {
  return res.json({ savedArtisanIds: db.toggleSavedArtisan(req.params.id) });
});

app.post("/api/newsletter", (req, res) => {
  const { email } = req.body as { email?: string };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }
  const count = db.subscribeNewsletter(email);
  return res.json({ subscribed: true, subscribers: count });
});

// Products CRUD
app.get("/api/products", (req, res) => {
  const category = typeof req.query.category === "string" ? req.query.category : undefined;
  const artisanId = typeof req.query.artisanId === "string" ? req.query.artisanId : undefined;
  const publishedOnly = req.query.publishedOnly === "true";
  res.json({ products: db.getProducts({ category, artisanId, publishedOnly }) });
});

app.get("/api/products/:id", (req, res) => {
  const product = db.getProduct(req.params.id);
  if (!product) return res.status(404).json({ error: "Product not found." });
  return res.json({ product });
});

app.post("/api/products", (req, res) => {
  const body = req.body as Partial<Product>;
  if (!body.titleEn || !body.titleEn.trim() || !Number(body.price) || Number(body.price) <= 0) {
    return res.status(400).json({ error: "Valid product title and positive selling price are required." });
  }
  const artisan = db.getArtisan(body.artisanId || "art-lakshmi") || db.getArtisans()[0];
  const now = new Date().toISOString();
  const stockNum = Math.max(0, Math.round(Number(body.stock ?? 5)));
  const priceNum = Math.max(1, Math.round(Number(body.price)));
  const product: Product = {
    id: `prod-${Date.now()}`,
    sku: `KS-${artisan.cluster.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 8999)}`,
    artisanId: artisan.id,
    artisanName: artisan.name,
    cluster: artisan.cluster,
    state: artisan.state,
    category: (body.category || artisan.craftFocus) as CraftCategory,
    imageUrl: body.imageUrl || "/src/assets/images/craft_banarasi_silk_1797765146892.jpg",
    originalImageUrl: body.originalImageUrl || body.imageUrl,
    titleEn: body.titleEn.trim(),
    titleHi: (body.titleHi || body.titleEn).trim(),
    descriptionEn: (body.descriptionEn || "").trim(),
    descriptionHi: (body.descriptionHi || body.descriptionEn || "").trim(),
    bulletsEn: Array.isArray(body.bulletsEn) ? body.bulletsEn : [],
    bulletsHi: Array.isArray(body.bulletsHi) ? body.bulletsHi : [],
    tags: Array.isArray(body.tags) ? body.tags : [],
    materials: Array.isArray(body.materials) ? body.materials : [],
    color: body.color || "Natural",
    dimensions: body.dimensions || "",
    weight: body.weight || "",
    productionDays: Math.max(1, Number(body.productionDays || 10)),
    hsnCode: body.hsnCode || "5007",
    gemCategory: body.gemCategory || "Handicrafts & Artisanal Goods",
    rawMaterialCost: Math.max(0, Number(body.rawMaterialCost || 0)),
    laborHours: Math.max(0, Number(body.laborHours || 1)),
    hourlyLaborRate: Math.max(0, Number(body.hourlyLaborRate || 60)),
    packagingCost: Math.max(0, Number(body.packagingCost || 0)),
    transportCost: Math.max(0, Number(body.transportCost || 0)),
    manufacturingCost: Math.max(0, Number(body.manufacturingCost || 0)),
    suggestedPrice: Math.max(0, Number(body.suggestedPrice || priceNum)),
    priceRangeMin: Math.max(0, Number(body.priceRangeMin || priceNum * 0.88)),
    priceRangeMax: Math.max(0, Number(body.priceRangeMax || priceNum * 1.12)),
    price: priceNum,
    wholesalePrice: body.wholesalePrice !== undefined ? Math.max(1, Math.round(Number(body.wholesalePrice))) : Math.round(priceNum * 0.9),
    moq: Math.max(1, Math.round(Number(body.moq || 1))),
    stock: stockNum,
    inStock: stockNum > 0,
    published: body.published !== false,
    moderated: true,
    status: body.published === false ? "draft" : stockNum > 0 ? "published" : "out_of_stock",
    dataOrigin: body.dataOrigin || "live_gemini",
    createdAt: now,
    updatedAt: now,
    views: 0,
    inquiriesCount: 0,
    voiceTranscript: body.voiceTranscript,
    sourceLanguage: body.sourceLanguage,
    pricingReason: body.pricingReason,
  };

  return res.status(201).json({ product: db.addProduct(product) });
});

app.patch("/api/products/:id", (req, res) => {
  const existing = db.getProduct(req.params.id);
  if (!existing) return res.status(404).json({ error: "Product not found." });
  const body = req.body as Partial<Product>;
  const patch: Partial<Product> = { ...body };
  // Never overwrite saved originalImageUrl unless explicitly provided with a non-empty value
  if (!body.originalImageUrl && existing.originalImageUrl) {
    patch.originalImageUrl = existing.originalImageUrl;
  } else if (!body.originalImageUrl && body.imageUrl && !existing.originalImageUrl) {
    patch.originalImageUrl = existing.imageUrl;
  }
  if (body.price !== undefined && Number(body.price) <= 0) {
    return res.status(400).json({ error: "Selling price must be greater than zero." });
  }
  if (body.stock !== undefined) {
    const stockNum = Math.max(0, Math.round(Number(body.stock)));
    patch.stock = stockNum;
    patch.inStock = stockNum > 0;
    if (stockNum === 0 && (body.published ?? existing.published)) {
      patch.status = "out_of_stock";
    } else if (stockNum > 0 && existing.status === "out_of_stock") {
      patch.status = (body.published ?? existing.published) ? "published" : "draft";
    }
  }
  const updated = db.updateProduct(req.params.id, patch);
  if (!updated) return res.status(404).json({ error: "Product not found." });
  return res.json({ product: updated });
});

app.delete("/api/products/:id", (req, res) => {
  const ok = db.deleteProduct(req.params.id);
  if (!ok) return res.status(404).json({ error: "Product not found." });
  return res.json({ deleted: true });
});

app.get("/api/products/:id/gem-export", (req, res) => {
  const product = db.getProduct(req.params.id);
  if (!product) return res.status(404).json({ error: "Product not found." });
  const artisan = db.getArtisan(product.artisanId);
  return res.json({
    simulatedIntegration: true,
    notice:
      "Marketplace export preview (SIMULATED). Real integration requires seller API onboarding and artisan identity verification.",
    gemPayload: {
      sellerProfile: {
        artisanName: artisan?.name || product.artisanName,
        cluster: product.cluster,
        state: product.state,
        verificationStatus: artisan?.verifiedStatus || "pending",
      },
      catalogItem: {
        sku: product.sku,
        category: product.gemCategory,
        hsnCode: product.hsnCode,
        titleEnglish: product.titleEn,
        titleHindi: product.titleHi,
        materials: product.materials,
        dimensions: product.dimensions,
        weight: product.weight,
        unitPriceINR: product.price,
        minimumOrderQuantity: product.moq,
        availableStock: product.stock,
        countryOfOrigin: "India",
      },
    },
  });
});

// Quotations & Orders
app.get("/api/inquiries", (req, res) => {
  const artisanId = typeof req.query.artisanId === "string" ? req.query.artisanId : undefined;
  res.json({ inquiries: db.getInquiries(artisanId) });
});

app.post("/api/inquiries", (req, res) => {
  const body = req.body as Partial<BuyerInquiry>;
  if (!body.productId || !body.buyerName || !body.quantity || !body.offeredPricePerUnit) {
    return res.status(400).json({ error: "Missing required quotation fields." });
  }
  const product = db.getProduct(body.productId);
  if (!product) return res.status(404).json({ error: "Product not found." });
  const now = new Date().toISOString();

  const inquiry: BuyerInquiry = {
    id: `inq-${Date.now()}`,
    productId: product.id,
    productTitle: product.titleEn,
    productImage: product.imageUrl,
    artisanId: product.artisanId,
    artisanName: product.artisanName,
    buyerName: body.buyerName.trim(),
    organization: (body.organization || db.getBuyerProfile().businessName).trim(),
    buyerType: body.buyerType || "b2b_retailer",
    quantity: Math.max(1, Number(body.quantity)),
    offeredPricePerUnit: Math.max(1, Number(body.offeredPricePerUnit)),
    deliveryLocation: body.deliveryLocation || db.getBuyerProfile().location,
    requiredByDate: body.requiredByDate,
    message: (body.message || "Interested in ordering this handcrafted item.").trim(),
    status: "new",
    history: [
      {
        at: now,
        actor: "buyer",
        action: "Submitted bulk quotation request",
        pricePerUnit: Math.max(1, Number(body.offeredPricePerUnit)),
        note: body.message,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  return res.status(201).json({ inquiry: db.addInquiry(inquiry) });
});

app.post("/api/inquiries/:id/respond", (req, res) => {
  const result = db.respondInquiry(req.params.id, req.body);
  if (!result) return res.status(404).json({ error: "Quotation not found." });
  return res.json(result);
});

app.get("/api/orders", (_req, res) => {
  res.json({ orders: db.getOrders() });
});

app.patch("/api/orders/:id", (req, res) => {
  const { status } = req.body as { status: MarketplaceOrder["status"] };
  const updated = db.updateOrderStatus(req.params.id, status);
  if (!updated) return res.status(404).json({ error: "Order not found." });
  return res.json({ order: updated });
});

// Messages
app.get("/api/messages", (req, res) => {
  const artisanId = typeof req.query.artisanId === "string" ? req.query.artisanId : undefined;
  res.json({ messages: db.getMessages(artisanId) });
});

app.post("/api/messages", (req, res) => {
  const body = req.body as Partial<ChatMessage>;
  if (!body.artisanId || !body.text?.trim()) {
    return res.status(400).json({ error: "artisanId and message text are required." });
  }
  const artisan = db.getArtisan(body.artisanId);
  const msg: ChatMessage = {
    id: `msg-${Date.now()}`,
    threadId: `thread-${body.artisanId}`,
    artisanId: body.artisanId,
    artisanName: artisan?.name || body.artisanName || "Artisan",
    buyerOrg: body.buyerOrg || db.getBuyerProfile().businessName,
    productId: body.productId,
    productTitle: body.productTitle,
    senderRole: body.senderRole || "buyer",
    senderName: body.senderName || db.getBuyerProfile().contactPerson,
    text: body.text.trim(),
    language: body.language || "en",
    createdAt: new Date().toISOString(),
  };
  return res.status(201).json({ message: db.addMessage(msg) });
});

app.post("/api/notifications/:id/read", (req, res) => {
  const updated = db.markNotificationRead(req.params.id);
  if (!updated) return res.status(404).json({ error: "Notification not found." });
  return res.json({ notification: updated });
});

app.get("/api/jobs/:id", (req, res) => {
  const job = db.getJob(req.params.id);
  if (!job) return res.status(404).json({ error: "Job not found." });
  return res.json({ job });
});

app.get("/api/admin/metrics", (_req, res) => {
  res.json(db.getAdminMetrics());
});

// AI Endpoints
app.post("/api/ai/analyze-image", async (req, res) => {
  if (!checkRateLimit(req.ip || "local")) return res.status(429).json({ error: "Too many requests." });
  const job = db.createJob("image_analysis");
  try {
    const result = await analyzeProductImage(req.body);
    db.updateJob(job.id, "completed");
    return res.json({ jobId: job.id, analysis: result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Image analysis failed.";
    db.updateJob(job.id, "failed", msg);
    return res.status(502).json({ error: msg, jobId: job.id });
  }
});

app.post("/api/ai/enhance-image", async (req, res) => {
  if (!checkRateLimit(req.ip || "local")) return res.status(429).json({ error: "Too many requests." });
  const job = db.createJob("image_analysis");
  try {
    const result = await enhanceImageStudioRequest(req.body);
    db.updateJob(job.id, "completed");
    return res.json({ jobId: job.id, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Image enhancement check failed.";
    db.updateJob(job.id, "failed", msg);
    return res.status(502).json({ error: msg, jobId: job.id });
  }
});

app.post("/api/ai/transcribe", async (req, res) => {
  if (!checkRateLimit(req.ip || "local")) return res.status(429).json({ error: "Too many requests." });
  const job = db.createJob("transcribe");
  try {
    const result = await transcribeVoiceNote(req.body);
    db.updateJob(job.id, "completed");
    return res.json({ jobId: job.id, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Audio transcription failed.";
    db.updateJob(job.id, "failed", msg);
    return res.status(502).json({ error: msg, jobId: job.id });
  }
});

app.post("/api/ai/catalog", async (req, res) => {
  if (!checkRateLimit(req.ip || "local")) return res.status(429).json({ error: "Too many requests." });
  const job = db.createJob("catalog");
  try {
    const result = await generateBilingualCatalog(req.body);
    db.updateJob(job.id, "completed");
    return res.json({ jobId: job.id, catalog: result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Bilingual catalog generation failed.";
    db.updateJob(job.id, "failed", msg);
    return res.status(502).json({ error: msg, jobId: job.id });
  }
});

app.post("/api/ai/pricing", async (req, res) => {
  if (!checkRateLimit(req.ip || "local")) return res.status(429).json({ error: "Too many requests." });
  const job = db.createJob("pricing");
  try {
    const result = await suggestDynamicPrice(req.body);
    db.updateJob(job.id, "completed");
    return res.json({ jobId: job.id, pricing: result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Pricing calculation failed.";
    db.updateJob(job.id, "failed", msg);
    return res.status(502).json({ error: msg, jobId: job.id });
  }
});

app.post("/api/ai/buyer-search", async (req, res) => {
  if (!checkRateLimit(req.ip || "local")) return res.status(429).json({ error: "Too many requests." });
  const job = db.createJob("search");
  try {
    const { query } = req.body as { query?: string };
    const result = await runBuyerAISearch(query || "");
    db.updateJob(job.id, "completed");
    return res.json({ jobId: job.id, result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Search failed.";
    db.updateJob(job.id, "failed", msg);
    return res.status(502).json({ error: msg, jobId: job.id });
  }
});

app.post("/api/ai/translate", async (req, res) => {
  if (!checkRateLimit(req.ip || "local")) return res.status(429).json({ error: "Too many requests." });
  const job = db.createJob("translate");
  try {
    const result = await translateMessage(req.body);
    db.updateJob(job.id, "completed");
    return res.json({ jobId: job.id, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Translation failed.";
    db.updateJob(job.id, "failed", msg);
    return res.status(502).json({ error: msg, jobId: job.id });
  }
});

app.post("/api/ai/tts", async (req, res) => {
  if (!checkRateLimit(req.ip || "local", 80)) return res.status(429).json({ error: "Too many requests." });
  const job = db.createJob("tts");
  try {
    const result = await synthesizeSpeech(req.body);
    db.updateJob(job.id, "completed");
    return res.json({ jobId: job.id, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Speech synthesis failed.";
    db.updateJob(job.id, "failed", msg);
    return res.status(502).json({ error: msg, jobId: job.id });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";
  const distPath = path.resolve(process.cwd(), "dist");

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[KalaSetu] Server running on http://localhost:${PORT} (Gemini: ${isGeminiConfigured()})`);
  });
}

startServer().catch((err) => {
  console.error("[KalaSetu] Failed to start server:", err);
  process.exit(1);
});
