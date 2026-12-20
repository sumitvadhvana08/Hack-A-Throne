import fs from "fs";
import path from "path";
import type {
  AdminMetrics,
  AIJob,
  Artisan,
  ArtisanNotification,
  BuyerInquiry,
  BuyerProfile,
  ChatMessage,
  MarketplaceOrder,
  Product,
} from "../src/types/index.ts";
import {
  SEED_ARTISANS,
  SEED_BUYER_PROFILE,
  SEED_COMPARABLES,
  SEED_INQUIRIES,
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
  SEED_ORDERS,
  SEED_PRODUCTS,
} from "./seedData.ts";

interface DatabaseState {
  artisans: Artisan[];
  buyerProfile: BuyerProfile;
  products: Product[];
  inquiries: BuyerInquiry[];
  orders: MarketplaceOrder[];
  messages: ChatMessage[];
  savedProductIds: string[];
  savedArtisanIds: string[];
  notifications: ArtisanNotification[];
  newsletter: string[];
  jobs: AIJob[];
}

const DATA_DIR = path.resolve(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

function createInitialState(): DatabaseState {
  return {
    artisans: structuredClone(SEED_ARTISANS),
    buyerProfile: structuredClone(SEED_BUYER_PROFILE),
    products: structuredClone(SEED_PRODUCTS),
    inquiries: structuredClone(SEED_INQUIRIES),
    orders: structuredClone(SEED_ORDERS),
    messages: structuredClone(SEED_MESSAGES),
    savedProductIds: ["prod-banarasi-01", "prod-bluepottery-01"],
    savedArtisanIds: ["art-lakshmi"],
    notifications: structuredClone(SEED_NOTIFICATIONS),
    newsletter: [],
    jobs: [],
  };
}

class LocalJsonStore {
  private state: DatabaseState;

  constructor() {
    this.state = this.load();
  }

  private load(): DatabaseState {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, "utf8");
        const parsed = JSON.parse(raw) as Partial<DatabaseState>;
        if (Array.isArray(parsed.products) && Array.isArray(parsed.artisans)) {
          const fresh = createInitialState();
          return {
            ...fresh,
            ...parsed,
            buyerProfile: parsed.buyerProfile || fresh.buyerProfile,
            orders: Array.isArray(parsed.orders) ? parsed.orders : fresh.orders,
            messages: Array.isArray(parsed.messages) ? parsed.messages : fresh.messages,
            savedProductIds: Array.isArray(parsed.savedProductIds) ? parsed.savedProductIds : fresh.savedProductIds,
            savedArtisanIds: Array.isArray(parsed.savedArtisanIds) ? parsed.savedArtisanIds : fresh.savedArtisanIds,
            newsletter: Array.isArray(parsed.newsletter) ? parsed.newsletter : [],
          };
        }
      }
    } catch {
      // Fall back to fresh seed state if file is unreadable
    }
    const fresh = createInitialState();
    this.persist(fresh);
    return fresh;
  }

  private persist(state: DatabaseState = this.state): void {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), "utf8");
    } catch (err) {
      console.error("[store] Failed to persist db.json:", err);
    }
  }

  getArtisans(): Artisan[] {
    return this.state.artisans;
  }

  getArtisan(id: string): Artisan | undefined {
    return this.state.artisans.find((a) => a.id === id);
  }

  updateArtisan(id: string, patch: Partial<Artisan>): Artisan | null {
    const idx = this.state.artisans.findIndex((a) => a.id === id);
    if (idx === -1) return null;
    this.state.artisans[idx] = { ...this.state.artisans[idx], ...patch, id };
    this.persist();
    return this.state.artisans[idx];
  }

  getBuyerProfile(): BuyerProfile {
    return this.state.buyerProfile;
  }

  updateBuyerProfile(patch: Partial<BuyerProfile>): BuyerProfile {
    this.state.buyerProfile = { ...this.state.buyerProfile, ...patch, id: this.state.buyerProfile.id };
    this.persist();
    return this.state.buyerProfile;
  }

  getProducts(filters?: { category?: string; artisanId?: string; publishedOnly?: boolean }): Product[] {
    return this.state.products
      .filter((p) => {
        if (filters?.publishedOnly && !p.published) return false;
        if (filters?.category && filters.category !== "all" && p.category !== filters.category) return false;
        if (filters?.artisanId && p.artisanId !== filters.artisanId) return false;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getProduct(id: string): Product | undefined {
    return this.state.products.find((p) => p.id === id);
  }

  addProduct(product: Product): Product {
    this.state.products.unshift(product);
    const artisan = this.getArtisan(product.artisanId);
    if (artisan) {
      artisan.activeListings = this.state.products.filter(
        (p) => p.artisanId === artisan.id && p.published
      ).length;
    }
    this.persist();
    return product;
  }

  updateProduct(id: string, patch: Partial<Product>): Product | null {
    const idx = this.state.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const updated: Product = {
      ...this.state.products[idx],
      ...patch,
      id: this.state.products[idx].id,
      updatedAt: new Date().toISOString(),
    };
    this.state.products[idx] = updated;
    const artisan = this.getArtisan(updated.artisanId);
    if (artisan) {
      artisan.activeListings = this.state.products.filter(
        (p) => p.artisanId === artisan.id && p.published
      ).length;
    }
    this.persist();
    return updated;
  }

  deleteProduct(id: string): boolean {
    const before = this.state.products.length;
    const removed = this.state.products.find((p) => p.id === id);
    this.state.products = this.state.products.filter((p) => p.id !== id);
    if (removed) {
      const artisan = this.getArtisan(removed.artisanId);
      if (artisan) {
        artisan.activeListings = this.state.products.filter(
          (p) => p.artisanId === artisan.id && p.published
        ).length;
      }
      this.persist();
    }
    return this.state.products.length < before;
  }

  getComparables() {
    return SEED_COMPARABLES;
  }

  getInquiries(artisanId?: string): BuyerInquiry[] {
    return this.state.inquiries
      .filter((inq) => (!artisanId ? true : inq.artisanId === artisanId))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  addInquiry(inquiry: BuyerInquiry): BuyerInquiry {
    this.state.inquiries.unshift(inquiry);
    const product = this.getProduct(inquiry.productId);
    if (product) {
      product.inquiriesCount = (product.inquiriesCount || 0) + 1;
      product.views = (product.views || 0) + 1;
    }
    const notification: ArtisanNotification = {
      id: `notif-${Date.now()}`,
      artisanId: inquiry.artisanId,
      type: "inquiry",
      titleKey: "newInquiry",
      messages: {
        en: `${inquiry.organization} requested ${inquiry.quantity} units of "${inquiry.productTitle}" at ₹${inquiry.offeredPricePerUnit.toLocaleString("en-IN")}.`,
        hi: `${inquiry.organization} ने "${inquiry.productTitle}" की ${inquiry.quantity} इकाइयाँ ₹${inquiry.offeredPricePerUnit.toLocaleString("en-IN")} प्रति पीस में माँगी हैं।`,
        gu: `${inquiry.organization} એ "${inquiry.productTitle}" ના ${inquiry.quantity} નંગ ₹${inquiry.offeredPricePerUnit.toLocaleString("en-IN")} ભાવે માંગ્યા છે.`,
        mr: `${inquiry.organization} ने "${inquiry.productTitle}" चे ${inquiry.quantity} नग ₹${inquiry.offeredPricePerUnit.toLocaleString("en-IN")} दराने मागवले आहेत.`,
        bn: `${inquiry.organization} "${inquiry.productTitle}"-এর ${inquiry.quantity}টি পিস ₹${inquiry.offeredPricePerUnit.toLocaleString("en-IN")} দরে চেয়েছে।`,
        ta: `${inquiry.organization} "${inquiry.productTitle}" ${inquiry.quantity} எண்ணிக்கை ₹${inquiry.offeredPricePerUnit.toLocaleString("en-IN")} விலையில் கோரியுள்ளது.`,
      },
      read: false,
      createdAt: new Date().toISOString(),
    };
    this.state.notifications.unshift(notification);
    this.persist();
    return inquiry;
  }

  respondInquiry(
    id: string,
    payload: {
      status: BuyerInquiry["status"];
      actor?: "buyer" | "seller";
      artisanResponse?: string;
      counterPricePerUnit?: number;
      productionTimelineDays?: number;
    }
  ): { inquiry: BuyerInquiry; createdOrder?: MarketplaceOrder } | null {
    const inq = this.state.inquiries.find((i) => i.id === id);
    if (!inq) return null;
    const now = new Date().toISOString();
    const actor = payload.actor || "seller";

    inq.status = payload.status;
    inq.updatedAt = now;
    if (payload.artisanResponse) inq.artisanResponse = payload.artisanResponse;
    if (payload.counterPricePerUnit) inq.counterPricePerUnit = payload.counterPricePerUnit;
    if (payload.productionTimelineDays) inq.productionTimelineDays = payload.productionTimelineDays;

    const actionLabel =
      payload.status === "accepted"
        ? actor === "buyer" ? "Buyer accepted counter-offer" : "Seller accepted quotation"
        : payload.status === "countered"
          ? actor === "buyer" ? "Buyer requested price modification" : "Seller sent counter-offer"
          : `${actor === "buyer" ? "Buyer" : "Seller"} declined quotation`;

    inq.history = [
      ...(inq.history || []),
      {
        at: now,
        actor,
        action: actionLabel,
        pricePerUnit: payload.counterPricePerUnit || inq.offeredPricePerUnit,
        note: payload.artisanResponse,
      },
    ];

    let createdOrder: MarketplaceOrder | undefined;
    if (payload.status === "accepted") {
      const agreedPrice = inq.counterPricePerUnit || inq.offeredPricePerUnit;
      const artisan = this.getArtisan(inq.artisanId);
      if (artisan) {
        artisan.completedOrders += 1;
        artisan.monthlyRevenue += inq.quantity * agreedPrice;
      }
      const existingOrd = this.state.orders.find((o) => o.inquiryId === inq.id);
      if (!existingOrd) {
        createdOrder = {
          id: `ord-${Date.now()}`,
          orderNumber: `KS-ORD-${Math.floor(1000 + Math.random() * 8999)}`,
          inquiryId: inq.id,
          productId: inq.productId,
          productTitle: inq.productTitle,
          productImage: inq.productImage,
          artisanId: inq.artisanId,
          artisanName: inq.artisanName,
          buyerOrganization: inq.organization,
          quantity: inq.quantity,
          unitPrice: agreedPrice,
          totalAmount: inq.quantity * agreedPrice,
          deliveryLocation: inq.deliveryLocation || "India",
          status: "confirmed",
          createdAt: now,
          updatedAt: now,
        };
        this.state.orders.unshift(createdOrder);
      }
    }

    this.persist();
    return { inquiry: inq, createdOrder };
  }

  getOrders(): MarketplaceOrder[] {
    return this.state.orders.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  updateOrderStatus(id: string, status: MarketplaceOrder["status"]): MarketplaceOrder | null {
    const ord = this.state.orders.find((o) => o.id === id);
    if (!ord) return null;
    ord.status = status;
    ord.updatedAt = new Date().toISOString();
    this.persist();
    return ord;
  }

  getMessages(artisanId?: string): ChatMessage[] {
    return this.state.messages
      .filter((m) => (!artisanId ? true : m.artisanId === artisanId))
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  addMessage(msg: ChatMessage): ChatMessage {
    this.state.messages.push(msg);
    this.persist();
    return msg;
  }

  toggleSavedProduct(productId: string): string[] {
    if (this.state.savedProductIds.includes(productId)) {
      this.state.savedProductIds = this.state.savedProductIds.filter((id) => id !== productId);
    } else {
      this.state.savedProductIds.unshift(productId);
    }
    this.persist();
    return this.state.savedProductIds;
  }

  toggleSavedArtisan(artisanId: string): string[] {
    if (this.state.savedArtisanIds.includes(artisanId)) {
      this.state.savedArtisanIds = this.state.savedArtisanIds.filter((id) => id !== artisanId);
    } else {
      this.state.savedArtisanIds.unshift(artisanId);
    }
    this.persist();
    return this.state.savedArtisanIds;
  }

  getSavedProductIds(): string[] {
    return this.state.savedProductIds;
  }

  getSavedArtisanIds(): string[] {
    return this.state.savedArtisanIds;
  }

  getNotifications(artisanId?: string): ArtisanNotification[] {
    return this.state.notifications
      .filter((n) => (!artisanId ? true : n.artisanId === artisanId))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  markNotificationRead(id: string): ArtisanNotification | null {
    const notif = this.state.notifications.find((n) => n.id === id);
    if (!notif) return null;
    notif.read = true;
    this.persist();
    return notif;
  }

  subscribeNewsletter(email: string): number {
    const clean = email.trim().toLowerCase();
    if (!this.state.newsletter.includes(clean)) {
      this.state.newsletter.push(clean);
      this.persist();
    }
    return this.state.newsletter.length;
  }

  createJob(type: AIJob["type"]): AIJob {
    const now = new Date().toISOString();
    const job: AIJob = {
      id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      status: "processing",
      createdAt: now,
      updatedAt: now,
    };
    this.state.jobs.unshift(job);
    if (this.state.jobs.length > 50) this.state.jobs = this.state.jobs.slice(0, 50);
    this.persist();
    return job;
  }

  updateJob(id: string, status: AIJob["status"], error?: string): AIJob | null {
    const job = this.state.jobs.find((j) => j.id === id);
    if (!job) return null;
    job.status = status;
    job.error = error;
    job.updatedAt = new Date().toISOString();
    this.persist();
    return job;
  }

  getJob(id: string): AIJob | undefined {
    return this.state.jobs.find((j) => j.id === id);
  }

  getAdminMetrics(): AdminMetrics {
    const published = this.state.products.filter((p) => p.published);
    const totalInventoryValue = published.reduce((sum, p) => sum + p.price * p.stock, 0);
    const gemReadyListings = published.filter((p) => Boolean(p.hsnCode && p.gemCategory)).length;

    const clusterMap = new Map<
      string,
      { cluster: string; state: string; artisans: number; listings: number; revenue: number }
    >();

    for (const artisan of this.state.artisans) {
      const existing = clusterMap.get(artisan.cluster) || {
        cluster: artisan.cluster,
        state: artisan.state,
        artisans: 0,
        listings: 0,
        revenue: 0,
      };
      existing.artisans += 1;
      existing.revenue += artisan.monthlyRevenue;
      clusterMap.set(artisan.cluster, existing);
    }
    for (const product of published) {
      const existing = clusterMap.get(product.cluster);
      if (existing) existing.listings += 1;
    }

    const catMap = new Map<string, { count: number; totalPrice: number }>();
    for (const product of published) {
      const cur = catMap.get(product.category) || { count: 0, totalPrice: 0 };
      cur.count += 1;
      cur.totalPrice += product.price;
      catMap.set(product.category, cur);
    }

    return {
      totalArtisans: this.state.artisans.length,
      verifiedArtisans: this.state.artisans.filter((a) => a.verifiedStatus === "verified").length,
      publishedListings: published.length,
      totalInventoryValue,
      totalInquiries: this.state.inquiries.length,
      totalOrders: this.state.orders.length,
      estimatedMonthlyOrders: this.state.artisans.reduce((s, a) => s + a.completedOrders, 0),
      avgPriceUpliftPct: 24,
      gemReadyListings,
      newsletterSubscribers: this.state.newsletter.length,
      clusterBreakdown: Array.from(clusterMap.values()),
      categoryBreakdown: Array.from(catMap.entries()).map(([category, v]) => ({
        category: category as Product["category"],
        count: v.count,
        avgPrice: Math.round(v.totalPrice / v.count),
      })),
      simulatedNote:
        "Illustrative demo metrics combined with live session changes. No unverified government claims.",
    };
  }
}

export const db = new LocalJsonStore();
