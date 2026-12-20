import { useState } from "react";
import {
  BarChart3,
  Camera,
  Check,
  CloudOff,
  Copy,
  FileJson,
  Grid,
  Home,
  Languages,
  List,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Undo2,
  User,
  Wifi,
} from "lucide-react";
import { LANGUAGES, TRANSLATIONS } from "../../i18n/translations.ts";
import { api } from "../../lib/api.ts";
import type { QueuedListing } from "../../lib/offlineQueue.ts";
import type {
  Artisan,
  ArtisanNotification,
  BuyerInquiry,
  ChatMessage,
  CraftCategory,
  LanguageCode,
  MarketplaceOrder,
  Product,
} from "../../types/index.ts";
import { ImageWithFallback } from "../ImageWithFallback.tsx";
import { BrandMark } from "../ui/BrandMark.tsx";
import { EmptyState, StatusLabel } from "../ui/SharedUI.tsx";
import { VoiceButton } from "../VoiceButton.tsx";
import { PricingAssistantPage } from "./PricingAssistantPage.tsx";
import { StandaloneStudio } from "./StandaloneStudio.tsx";

export type SellerRoute =
  | "dashboard"
  | "products"
  | "studio"
  | "pricing"
  | "orders"
  | "messages"
  | "analytics"
  | "profile";

interface SellerAppProps {
  route: SellerRoute;
  onNavigate: (path: string) => void;
  artisans: Artisan[];
  activeArtisan: Artisan;
  onSelectArtisan: (id: string) => void;
  onArtisanUpdated: (artisan: Artisan) => void;
  language: LanguageCode;
  onSelectLanguage: (lang: LanguageCode) => void;
  products: Product[];
  inquiries: BuyerInquiry[];
  orders: MarketplaceOrder[];
  messages: ChatMessage[];
  notifications: ArtisanNotification[];
  offlineMode: boolean;
  onToggleOffline: () => void;
  offlineQueue: QueuedListing[];
  onSyncQueue: () => Promise<void>;
  onOpenWizard: () => void;
  onProductUpdated: (p: Product) => void;
  onProductDeleted: (id: string) => void;
  onInquiryUpdated: (inq: BuyerInquiry, createdOrder?: MarketplaceOrder) => void;
  onOrderUpdated: (ord: MarketplaceOrder) => void;
  onMessageSent: (msg: ChatMessage) => void;
  onNotificationRead: (id: string) => void;
}

export function SellerApp(props: SellerAppProps) {
  const {
    route,
    onNavigate,
    artisans,
    activeArtisan,
    onSelectArtisan,
    language,
    onSelectLanguage,
    products,
    inquiries,
    orders,
    messages,
    notifications,
    offlineMode,
    onToggleOffline,
    offlineQueue,
    onSyncQueue,
    onOpenWizard,
    onProductUpdated,
    onProductDeleted,
    onInquiryUpdated,
    onOrderUpdated,
    onMessageSent,
    onNotificationRead,
    onArtisanUpdated,
  } = props;

  const t = TRANSLATIONS[language];
  const myProducts = products.filter((p) => p.artisanId === activeArtisan.id);
  const myInquiries = inquiries.filter((i) => i.artisanId === activeArtisan.id);
  const myOrders = orders.filter((o) => o.artisanId === activeArtisan.id);
  const myMessages = messages.filter((m) => m.artisanId === activeArtisan.id);
  const myNotifications = notifications.filter((n) => n.artisanId === activeArtisan.id && !n.read);

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [prodSearch, setProdSearch] = useState("");
  const [prodCat, setProdCat] = useState<CraftCategory | "all">("all");
  const [orderTab, setOrderTab] = useState<string>("all");
  const [counterModal, setCounterModal] = useState<BuyerInquiry | null>(null);
  const [counterPrice, setCounterPrice] = useState(0);
  const [counterDays, setCounterDays] = useState(12);
  const [counterNote, setCounterNote] = useState("");
  const [deletedUndo, setDeletedUndo] = useState<Product | null>(null);
  const [gemModal, setGemModal] = useState<{ notice: string; payload: Record<string, unknown> } | null>(null);
  const [syncing, setSyncing] = useState(false);

  // Messages state
  const [chatText, setChatText] = useState("");
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);

  // Profile editor
  const [bioDraft, setBioDraft] = useState(activeArtisan.bio);
  const [capDraft, setCapDraft] = useState(activeArtisan.productionCapacity);
  const [profileSaved, setProfileSaved] = useState(false);

  const navItems: Array<{ id: SellerRoute; label: string; icon: React.ReactNode; primary?: boolean }> = [
    { id: "dashboard", label: "Home", icon: <Home className="w-4 h-4" />, primary: true },
    { id: "products", label: "My Products", icon: <Package className="w-4 h-4" />, primary: true },
    { id: "studio", label: "AI Studio", icon: <Camera className="w-4 h-4" />, primary: true },
    { id: "orders", label: "Orders", icon: <ShoppingBag className="w-4 h-4" />, primary: true },
    { id: "pricing", label: "Pricing", icon: <TrendingUp className="w-4 h-4" /> },
    { id: "messages", label: "Messages", icon: <MessageSquare className="w-4 h-4" /> },
    { id: "analytics", label: "Analytics", icon: <BarChart3 className="w-4 h-4" /> },
    { id: "profile", label: "Profile", icon: <User className="w-4 h-4" />, primary: true },
  ];

  const filteredProducts = myProducts.filter((p) => {
    if (prodCat !== "all" && p.category !== prodCat) return false;
    if (!prodSearch.trim()) return true;
    const q = prodSearch.toLowerCase();
    return p.titleEn.toLowerCase().includes(q) || p.titleHi.toLowerCase().includes(q);
  });

  async function handleDuplicate(p: Product) {
    const { product } = await api.createProduct({
      ...p,
      titleEn: `${p.titleEn} (Copy)`,
      published: false,
      status: "draft",
    });
    onProductUpdated(product);
  }

  async function handleDelete(p: Product) {
    await api.deleteProduct(p.id);
    setDeletedUndo(p);
    onProductDeleted(p.id);
  }

  async function handleUndo() {
    if (!deletedUndo) return;
    const { product } = await api.createProduct(deletedUndo);
    onProductUpdated(product);
    setDeletedUndo(null);
  }

  async function handleSendCounter() {
    if (!counterModal) return;
    const res = await api.respondInquiry(counterModal.id, {
      status: "countered",
      actor: "seller",
      counterPricePerUnit: counterPrice,
      productionTimelineDays: counterDays,
      artisanResponse: counterNote || `Can fulfill at ₹${counterPrice.toLocaleString("en-IN")}/unit in ${counterDays} days.`,
    });
    onInquiryUpdated(res.inquiry, res.createdOrder);
    setCounterModal(null);
  }

  async function handleTranslate(msg: ChatMessage) {
    setTranslatingId(msg.id);
    try {
      const { translatedText } = await api.translateMessage(msg.text, language);
      setTranslatedMap((prev) => ({ ...prev, [msg.id]: translatedText }));
    } catch {
      setTranslatedMap((prev) => ({
        ...prev,
        [msg.id]: "Translation requires GEMINI_API_KEY in Secrets.",
      }));
    } finally {
      setTranslatingId(null);
    }
  }

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatText.trim()) return;
    const { message } = await api.sendMessage({
      artisanId: activeArtisan.id,
      artisanName: activeArtisan.name,
      senderRole: "seller",
      senderName: activeArtisan.name,
      text: chatText,
      language,
    });
    onMessageSent(message);
    setChatText("");
  }

  const nextOrderStatus = (cur: MarketplaceOrder["status"]): MarketplaceOrder["status"] | null => {
    if (cur === "confirmed") return "in_production";
    if (cur === "in_production") return "shipped";
    if (cur === "shipped") return "completed";
    return null;
  };

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white border-r border-hairline p-4 sticky top-0 h-screen">
        <button
          type="button"
          onClick={() => onNavigate("/")}
          className="flex items-center gap-2.5 px-2 py-2 mb-5 cursor-pointer"
        >
          <BrandMark className="w-7 h-7" />
          <span className="font-bold text-base text-ink">KalaSetu</span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-brand bg-brand-soft px-1.5 py-0.5 rounded ml-auto">
            Seller
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenWizard}
          className="w-full min-h-[44px] mb-5 rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-hover flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product</span>
        </button>

        <nav className="space-y-1 flex-1">
          {navItems.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(`/seller/${item.id}`)}
                className={`w-full min-h-[42px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer ${
                  active ? "bg-brand-soft text-brand font-semibold" : "text-ink-muted hover:bg-panel hover:text-ink"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-hairline space-y-2">
          <button
            type="button"
            onClick={() => onNavigate("/buyer/dashboard")}
            className="w-full min-h-[40px] px-3 rounded-xl bg-panel text-xs font-semibold text-ink hover:bg-hairline cursor-pointer"
          >
            Switch to Buyer View
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/admin")}
            className="w-full min-h-[36px] px-3 rounded-xl text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
          >
            Partner Admin Console
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col pb-24 lg:pb-10">
        {/* Compact Seller Topbar */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-hairline px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => onNavigate("/")}
              className="lg:hidden mr-1 cursor-pointer shrink-0"
              aria-label="Home"
            >
              <BrandMark className="w-7 h-7" />
            </button>
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => onSelectLanguage(l.code)}
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  language === l.code ? "bg-brand text-white" : "bg-panel text-ink-muted hover:text-ink"
                }`}
              >
                {l.nativeLabel}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={activeArtisan.id}
              onChange={(e) => onSelectArtisan(e.target.value)}
              className="hidden sm:block min-h-[38px] px-2.5 rounded-lg border border-hairline bg-white text-xs font-medium text-ink cursor-pointer"
            >
              {artisans.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={onToggleOffline}
              className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                offlineMode ? "border-amber-300 bg-amber-50 text-amber-900" : "border-hairline bg-white text-ink"
              }`}
            >
              {offlineMode ? <CloudOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5 text-success" />}
              <span className="hidden sm:inline">{offlineMode ? "Offline" : "Online"}</span>
            </button>
          </div>
        </header>

        <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          {offlineQueue.length > 0 && (
            <div className="soft-card p-4 flex items-center justify-between gap-3">
              <p className="text-sm text-ink">
                <strong>{offlineQueue.length}</strong> listing{offlineQueue.length > 1 ? "s" : ""} saved offline waiting to sync.
              </p>
              <button
                type="button"
                disabled={offlineMode || syncing}
                onClick={async () => {
                  setSyncing(true);
                  await onSyncQueue();
                  setSyncing(false);
                }}
                className="min-h-[38px] px-4 rounded-xl bg-brand text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
                <span>Sync Now</span>
              </button>
            </div>
          )}

          {deletedUndo && (
            <div className="p-3.5 rounded-xl bg-ink text-white flex items-center justify-between text-sm">
              <span>Removed &ldquo;{deletedUndo.titleEn}&rdquo;</span>
              <button type="button" onClick={handleUndo} className="px-3 py-1 rounded-lg bg-white text-ink text-xs font-semibold flex items-center gap-1 cursor-pointer">
                <Undo2 className="w-3.5 h-3.5" /> Undo
              </button>
            </div>
          )}

          {/* DASHBOARD */}
          {route === "dashboard" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-ink-muted">{activeArtisan.cluster} · {activeArtisan.state}</p>
                  <h1 className="text-2xl sm:text-3xl font-bold text-ink">
                    {t.studio.greeting}, welcome back!
                  </h1>
                </div>
                <div className="flex items-center gap-2.5">
                  <VoiceButton text={t.studio.welcomeVoiceText} language={language} offline={offlineMode} label={t.studio.listenWelcome} />
                  <button
                    type="button"
                    onClick={onOpenWizard}
                    className="min-h-[46px] px-5 rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-hover flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Product</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard label="Total Products" value={String(myProducts.length)} />
                <KpiCard label="Active Orders" value={String(myOrders.length)} />
                <KpiCard label="Pending Enquiries" value={String(myInquiries.filter((i) => i.status === "new").length)} />
                <KpiCard label="Monthly Sales (Demo)" value={`₹${activeArtisan.monthlyRevenue.toLocaleString("en-IN")}`} />
              </div>

              {/* AI Assistant Quick Launch Card */}
              <div className="rounded-[24px] p-6 sm:p-8 bg-ink text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2 max-w-xl">
                  <p className="text-xs font-semibold uppercase tracking-wide text-lime">Virtual Business Manager</p>
                  <h2 className="text-2xl font-bold">Let AI handle your product listing.</h2>
                  <p className="text-sm text-white/70">
                    Enhance mobile photos, turn regional voice notes into bilingual catalogues, and calculate fair margins.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button type="button" onClick={onOpenWizard} className="min-h-[44px] px-4 rounded-xl bg-brand text-white text-xs font-semibold cursor-pointer">
                    Create Catalogue
                  </button>
                  <button type="button" onClick={() => onNavigate("/seller/studio")} className="min-h-[44px] px-4 rounded-xl bg-white/10 text-white text-xs font-semibold hover:bg-white/20 cursor-pointer">
                    Enhance Image
                  </button>
                  <button type="button" onClick={() => onNavigate("/seller/pricing")} className="min-h-[44px] px-4 rounded-xl bg-white/10 text-white text-xs font-semibold hover:bg-white/20 cursor-pointer">
                    Calculate Price
                  </button>
                </div>
              </div>

              {/* Recent Notifications & Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="soft-card p-6 space-y-4">
                  <h3 className="text-base font-bold text-ink">Recent Buyer Alerts</h3>
                  {myNotifications.length === 0 ? (
                    <p className="text-sm text-ink-muted">You&apos;re all caught up on alerts.</p>
                  ) : (
                    <div className="space-y-3">
                      {myNotifications.map((n) => (
                        <div key={n.id} className="p-3.5 rounded-xl bg-canvas space-y-2">
                          <p className="text-sm text-ink leading-relaxed">{n.messages[language] || n.messages.en}</p>
                          <div className="flex items-center gap-2">
                            <VoiceButton text={n.messages[language] || n.messages.en} language={language} offline={offlineMode} compact />
                            <button type="button" onClick={() => onNotificationRead(n.id)} className="text-xs text-ink-muted hover:text-ink cursor-pointer">
                              Dismiss
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="soft-card p-6 space-y-4">
                  <h3 className="text-base font-bold text-ink">Recent Orders &amp; Enquiries</h3>
                  {myInquiries.slice(0, 3).map((inq) => (
                    <div key={inq.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-0 border-hairline">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">{inq.productTitle}</p>
                        <p className="text-xs text-ink-muted">{inq.organization} · {inq.quantity} units</p>
                      </div>
                      <StatusLabel status={inq.status} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* MY PRODUCTS */}
          {route === "products" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-ink">My Products</h1>
                  <p className="text-sm text-ink-muted">{myProducts.length} listings managed by {activeArtisan.name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setViewMode("grid")} className={`p-2.5 rounded-lg border cursor-pointer ${viewMode === "grid" ? "border-brand bg-brand-soft text-brand" : "border-hairline bg-white"}`}>
                    <Grid className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => setViewMode("list")} className={`p-2.5 rounded-lg border cursor-pointer ${viewMode === "list" ? "border-brand bg-brand-soft text-brand" : "border-hairline bg-white"}`}>
                    <List className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={onOpenWizard} className="min-h-[42px] px-4 rounded-xl bg-brand text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                    <Plus className="w-4 h-4" /> New Product
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <label className="relative flex-1">
                  <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder="Search your products..."
                    className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-hairline bg-white text-sm"
                  />
                </label>
                <select
                  value={prodCat}
                  onChange={(e) => setProdCat(e.target.value as CraftCategory | "all")}
                  className="min-h-[42px] px-3 rounded-xl border border-hairline bg-white text-sm"
                >
                  <option value="all">All Categories</option>
                  {(Object.keys(t.categories) as CraftCategory[]).map((c) => (
                    <option key={c} value={c}>{t.categories[c]}</option>
                  ))}
                </select>
              </div>

              {filteredProducts.length === 0 ? (
                <EmptyState
                  title="No products matched"
                  description="Add a new product using photo and voice, or clear your search filter."
                  action={<button type="button" onClick={onOpenWizard} className="min-h-[42px] px-4 rounded-xl bg-brand text-white text-xs font-semibold cursor-pointer">Add Product</button>}
                />
              ) : (
                <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" : "space-y-3"}>
                  {filteredProducts.map((p) => (
                    <article
                      key={p.id}
                      className={`soft-card overflow-hidden ${viewMode === "list" ? "flex flex-col sm:flex-row items-center gap-4 p-3" : "flex flex-col"}`}
                    >
                      <div className={viewMode === "list" ? "w-full sm:w-32 aspect-[4/3] rounded-xl overflow-hidden shrink-0 bg-panel" : "aspect-[4/3] bg-panel overflow-hidden"}>
                        <ImageWithFallback src={p.imageUrl} alt={p.titleEn} className="w-full h-full object-cover" />
                      </div>
                      <div className="p-4 flex-1 min-w-0 w-full space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-ink-muted">{t.categories[p.category]} · Stock {p.stock}</p>
                            <h3 className="text-sm sm:text-base font-semibold text-ink truncate">
                              {language === "hi" ? p.titleHi : p.titleEn}
                            </h3>
                          </div>
                          <StatusLabel status={p.published ? (p.inStock ? "published" : "out_of_stock") : "draft"} />
                        </div>
                        <p className="font-mono text-lg font-bold text-ink tabular-nums">₹{p.price.toLocaleString("en-IN")}</p>
                        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-hairline">
                          <button
                            type="button"
                            onClick={async () => {
                              const { product } = await api.updateProduct(p.id, { published: !p.published, status: !p.published ? "published" : "draft" });
                              onProductUpdated(product);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-panel text-[11px] font-semibold text-ink cursor-pointer"
                          >
                            {p.published ? "Unpublish" : "Publish"}
                          </button>
                          <button type="button" onClick={() => handleDuplicate(p)} className="px-2.5 py-1.5 rounded-lg border border-hairline text-[11px] font-medium flex items-center gap-1 cursor-pointer">
                            <Copy className="w-3 h-3" /> Duplicate
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await api.getGemExport(p.id);
                              setGemModal({ notice: res.notice, payload: res.gemPayload });
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-hairline text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                          >
                            <FileJson className="w-3 h-3" /> Export
                          </button>
                          <button type="button" onClick={() => handleDelete(p)} className="px-2.5 py-1.5 rounded-lg border border-hairline text-[11px] text-red-700 ml-auto cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* AI IMAGE STUDIO */}
          {route === "studio" && (
            <StandaloneStudio products={myProducts.length ? myProducts : products} language={language} offlineMode={offlineMode} />
          )}

          {/* AI PRICING ASSISTANT */}
          {route === "pricing" && (
            <PricingAssistantPage
              products={myProducts.length ? myProducts : products}
              language={language}
              offlineMode={offlineMode}
              onProductUpdated={onProductUpdated}
            />
          )}

          {/* ORDERS & ENQUIRIES */}
          {route === "orders" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-ink">Orders &amp; Enquiries</h1>
                <p className="text-sm text-ink-muted">Accept quotations, send counter-offers, and update production status.</p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-panel rounded-xl overflow-x-auto">
                {[
                  { id: "all", label: "All" },
                  { id: "new", label: "New Enquiries" },
                  { id: "countered", label: "Pending Quotations" },
                  { id: "confirmed", label: "Confirmed Orders" },
                  { id: "in_production", label: "In Production" },
                  { id: "shipped", label: "Shipped" },
                  { id: "completed", label: "Completed" },
                ].map((tb) => (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => setOrderTab(tb.id)}
                    className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      orderTab === tb.id ? "bg-white text-brand shadow-sm" : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {tb.label}
                  </button>
                ))}
              </div>

              <div className="space-y-4">
                {myInquiries
                  .filter((i) => orderTab === "all" || i.status === orderTab)
                  .map((inq) => (
                    <div key={inq.id} className="soft-card p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <img src={inq.productImage} alt={inq.productTitle} className="w-14 h-14 rounded-xl object-cover bg-panel" />
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs text-ink-muted">{inq.organization}</span>
                              <StatusLabel status={inq.status} />
                            </div>
                            <p className="text-sm sm:text-base font-semibold text-ink">{inq.productTitle}</p>
                            <p className="text-xs text-ink-muted">{inq.quantity} units · Requested ₹{inq.offeredPricePerUnit.toLocaleString("en-IN")}/unit</p>
                          </div>
                        </div>
                        <p className="font-mono text-lg font-bold text-ink tabular-nums">
                          ₹{(inq.quantity * (inq.counterPricePerUnit || inq.offeredPricePerUnit)).toLocaleString("en-IN")}
                        </p>
                      </div>
                      <p className="text-sm text-ink-muted">{inq.message}</p>
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-hairline">
                        {inq.status === "new" && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await api.respondInquiry(inq.id, {
                                  status: "accepted",
                                  actor: "seller",
                                  artisanResponse: "Quotation accepted. Preparing production schedule.",
                                });
                                onInquiryUpdated(res.inquiry, res.createdOrder);
                              }}
                              className="min-h-[38px] px-4 rounded-xl bg-success text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" /> Accept Quotation
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCounterModal(inq);
                                setCounterPrice(Math.round(inq.offeredPricePerUnit * 1.05));
                                setCounterNote("");
                              }}
                              className="min-h-[38px] px-4 rounded-xl bg-brand-soft text-brand text-xs font-semibold cursor-pointer"
                            >
                              Send Counter-Offer
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await api.respondInquiry(inq.id, { status: "declined", actor: "seller", artisanResponse: "Cannot fulfill right now." });
                                onInquiryUpdated(res.inquiry);
                              }}
                              className="min-h-[38px] px-4 rounded-xl border border-hairline text-xs font-medium text-ink-muted cursor-pointer"
                            >
                              Decline
                            </button>
                          </>
                        )}
                        {inq.artisanResponse && <span className="text-xs text-ink-muted self-center">{inq.artisanResponse}</span>}
                      </div>
                    </div>
                  ))}

                {myOrders
                  .filter((o) => orderTab === "all" || o.status === orderTab)
                  .map((ord) => {
                    const next = nextOrderStatus(ord.status);
                    return (
                      <div key={ord.id} className="soft-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-ink-muted">{ord.orderNumber}</span>
                            <StatusLabel status={ord.status} />
                          </div>
                          <p className="text-sm font-semibold text-ink">{ord.productTitle}</p>
                          <p className="text-xs text-ink-muted">{ord.buyerOrganization} · {ord.quantity} units · ₹{ord.totalAmount.toLocaleString("en-IN")}</p>
                        </div>
                        {next && (
                          <button
                            type="button"
                            onClick={async () => {
                              const { order } = await api.updateOrderStatus(ord.id, next);
                              onOrderUpdated(order);
                            }}
                            className="min-h-[40px] px-4 rounded-xl bg-ink text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            Mark as {next.replace("_", " ")}
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* MESSAGES */}
          {route === "messages" && (
            <div className="soft-card overflow-hidden flex flex-col h-[560px]">
              <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-ink">Buyer Conversations</h2>
                  <p className="text-xs text-ink-muted">Shared live threads with built-in AI translation</p>
                </div>
                <span className="text-xs font-semibold text-brand bg-brand-soft px-2.5 py-1 rounded-full">
                  {LANGUAGES.find((l) => l.code === language)?.nativeLabel}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-canvas">
                {myMessages.length === 0 ? (
                  <p className="text-sm text-ink-muted text-center pt-12">No messages yet for this artisan.</p>
                ) : (
                  myMessages.map((m) => (
                    <div key={m.id} className={`flex ${m.senderRole === "seller" ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[82%] p-3.5 rounded-2xl text-sm space-y-1.5 ${m.senderRole === "seller" ? "bg-brand text-white" : "bg-white border border-hairline text-ink"}`}>
                        <p className={`text-[11px] font-semibold ${m.senderRole === "seller" ? "text-white/75" : "text-ink-muted"}`}>
                          {m.senderName} ({m.senderRole})
                        </p>
                        <p>{m.text}</p>
                        {(translatedMap[m.id] || m.translatedText) && (
                          <p className={`text-xs pt-1.5 border-t ${m.senderRole === "seller" ? "border-white/20 text-white/90" : "border-hairline text-brand"}`}>
                            {translatedMap[m.id] || m.translatedText}
                          </p>
                        )}
                        {m.senderRole === "buyer" && (
                          <button
                            type="button"
                            onClick={() => handleTranslate(m)}
                            disabled={translatingId === m.id}
                            className="text-[11px] font-semibold text-brand flex items-center gap-1 cursor-pointer pt-1"
                          >
                            <Languages className="w-3 h-3" />
                            <span>{translatingId === m.id ? "Translating..." : "Translate"}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleSendChat} className="p-3 border-t border-hairline bg-white flex gap-2">
                <input
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Write a reply in your language..."
                  className="flex-1 min-h-[44px] px-4 rounded-full border border-hairline bg-canvas text-sm"
                />
                <button type="submit" className="min-h-[44px] px-5 rounded-full bg-brand text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer">
                  <Send className="w-4 h-4" /> Send
                </button>
              </form>
            </div>
          )}

          {/* ANALYTICS */}
          {route === "analytics" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-ink">Business Analytics</h1>
                <p className="text-sm text-ink-muted">Simple insights from illustrative demonstration data.</p>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard label="Product Views" value={String(myProducts.reduce((s, p) => s + p.views, 0))} />
                <KpiCard label="Buyer Enquiries" value={String(myInquiries.length)} />
                <KpiCard label="Conversion Rate" value="18.4%" />
                <KpiCard label="Avg Order Value" value="₹33,625" />
              </div>
              <div className="soft-card p-6 space-y-5">
                <h3 className="text-base font-bold text-ink">Monthly Sales Trend (Illustrative)</h3>
                <div className="grid grid-cols-6 gap-3 items-end h-52">
                  {[0.52, 0.65, 0.71, 0.84, 0.92, 1].map((mult, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-[11px] font-mono tabular-nums text-ink-muted">
                        ₹{Math.round((activeArtisan.monthlyRevenue * mult) / 1000)}k
                      </span>
                      <div className={`w-full max-w-[54px] rounded-t-xl ${idx === 5 ? "bg-brand" : "bg-brand-soft"}`} style={{ height: `${Math.round(mult * 100)}%` }} />
                      <span className="text-xs font-medium text-ink">{["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][idx]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* PROFILE */}
          {route === "profile" && (
            <div className="soft-card p-6 sm:p-8 max-w-2xl space-y-5">
              <div className="flex items-center gap-4">
                <img src={activeArtisan.avatarUrl} alt={activeArtisan.name} className="w-16 h-16 rounded-2xl object-cover border border-hairline" />
                <div>
                  <h2 className="text-xl font-bold text-ink">{activeArtisan.name}</h2>
                  <p className="text-xs text-ink-muted">{activeArtisan.cluster} · {activeArtisan.state}</p>
                  <div className="pt-1"><StatusLabel status={activeArtisan.verifiedStatus} /></div>
                </div>
              </div>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-muted">Production Capacity</span>
                <input value={capDraft} onChange={(e) => setCapDraft(e.target.value)} className="w-full min-h-[44px] px-3 rounded-xl border border-hairline text-sm" />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink-muted">Artisan Story / Bio</span>
                <textarea rows={3} value={bioDraft} onChange={(e) => setBioDraft(e.target.value)} className="w-full p-3 rounded-xl border border-hairline text-sm" />
              </label>
              <button
                type="button"
                onClick={async () => {
                  const { artisan } = await api.updateArtisan(activeArtisan.id, { bio: bioDraft, productionCapacity: capDraft, preferredLanguage: language });
                  onArtisanUpdated(artisan);
                  setProfileSaved(true);
                  setTimeout(() => setProfileSaved(false), 2000);
                }}
                className="min-h-[44px] px-6 rounded-xl bg-brand text-white text-sm font-semibold cursor-pointer"
              >
                {profileSaved ? "Profile Saved" : "Save Profile"}
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-[62px] bg-white/95 backdrop-blur-md border-t border-hairline grid grid-cols-5">
        {navItems.filter((n) => n.primary).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(`/seller/${item.id}`)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
              route === item.id ? "text-brand" : "text-ink-muted"
            }`}
          >
            {item.icon}
            <span className="truncate max-w-[68px]">{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Counter Offer Modal */}
      {counterModal && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-[24px] p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-ink">Send Counter Quotation</h3>
            <p className="text-xs text-ink-muted">{counterModal.productTitle} · {counterModal.quantity} units</p>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-ink-muted">Counter Price / Unit (₹)</span>
              <input type="number" value={counterPrice} onChange={(e) => setCounterPrice(Number(e.target.value))} className="w-full min-h-[42px] px-3 rounded-xl border border-hairline font-mono" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-ink-muted">Production Timeline (Days)</span>
              <input type="number" value={counterDays} onChange={(e) => setCounterDays(Number(e.target.value))} className="w-full min-h-[42px] px-3 rounded-xl border border-hairline font-mono" />
            </label>
            <textarea rows={2} value={counterNote} onChange={(e) => setCounterNote(e.target.value)} placeholder="Optional note about packaging or delivery..." className="w-full p-3 rounded-xl border border-hairline text-sm" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setCounterModal(null)} className="flex-1 min-h-[42px] rounded-xl border border-hairline text-sm font-medium cursor-pointer">Cancel</button>
              <button type="button" onClick={handleSendCounter} className="flex-1 min-h-[42px] rounded-xl bg-brand text-white text-sm font-semibold cursor-pointer">Send Offer</button>
            </div>
          </div>
        </div>
      )}

      {/* Marketplace Export Modal */}
      {gemModal && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-[24px] p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-ink">Structured Export Schema (Simulated)</h3>
              <button type="button" onClick={() => setGemModal(null)} className="text-sm font-semibold text-ink-muted cursor-pointer">Close</button>
            </div>
            <p className="text-xs text-ink-muted">{gemModal.notice}</p>
            <pre className="p-4 rounded-xl bg-canvas text-xs font-mono overflow-x-auto max-h-[60vh]">
              {JSON.stringify(gemModal.payload, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="soft-card p-5 space-y-1">
      <p className="text-xs font-medium text-ink-muted">{label}</p>
      <p className="font-mono text-2xl font-bold text-ink tabular-nums">{value}</p>
    </div>
  );
}
