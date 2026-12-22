import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Building2,
  Check,
  FileText,
  Home,
  Languages,
  Loader2,
  MapPin,
  MessageSquare,
  Package,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  User,
  X,
} from "lucide-react";
import { LANGUAGES, TRANSLATIONS } from "../../i18n/translations.ts";
import { api } from "../../lib/api.ts";
import type {
  Artisan,
  BuyerInquiry,
  BuyerProfile,
  BuyerSearchResult,
  ChatMessage,
  CraftCategory,
  LanguageCode,
  MarketplaceOrder,
  Product,
} from "../../types/index.ts";
import { ImageWithFallback } from "../ImageWithFallback.tsx";
import { PillButton } from "../landing/PalletUI.tsx";
import { BrandMark } from "../ui/BrandMark.tsx";
import { EmptyState, StatusLabel } from "../ui/SharedUI.tsx";

export type BuyerRoute =
  | "dashboard"
  | "explore"
  | "product-detail"
  | "artisans"
  | "quotations"
  | "orders"
  | "messages"
  | "saved"
  | "profile";

interface BuyerAppProps {
  route: BuyerRoute;
  selectedProductId?: string;
  onNavigate: (path: string) => void;
  buyerProfile: BuyerProfile;
  onBuyerProfileUpdated: (profile: BuyerProfile) => void;
  artisans: Artisan[];
  products: Product[];
  inquiries: BuyerInquiry[];
  orders: MarketplaceOrder[];
  messages: ChatMessage[];
  savedProductIds: string[];
  savedArtisanIds: string[];
  language: LanguageCode;
  onSelectLanguage: (lang: LanguageCode) => void;
  onToggleSavedProduct: (productId: string) => Promise<void>;
  onToggleSavedArtisan: (artisanId: string) => Promise<void>;
  onInquiryCreated: (inq: BuyerInquiry) => void;
  onInquiryUpdated: (inq: BuyerInquiry, createdOrder?: MarketplaceOrder) => void;
  onMessageSent: (msg: ChatMessage) => void;
}

const BUYER_CATEGORIES: Array<{ id: CraftCategory | "all"; label: string }> = [
  { id: "all", label: "All Crafts" },
  { id: "textile", label: "Textiles" },
  { id: "pottery", label: "Pottery" },
  { id: "metalwork", label: "Metalwork" },
  { id: "wood", label: "Woodcraft" },
  { id: "jewelry", label: "Jewelry" },
];

const ORDER_STEPS: MarketplaceOrder["status"][] = [
  "confirmed",
  "in_production",
  "shipped",
  "completed",
];

export function BuyerApp(props: BuyerAppProps) {
  const {
    route,
    selectedProductId,
    onNavigate,
    buyerProfile,
    onBuyerProfileUpdated,
    artisans,
    products,
    inquiries,
    orders,
    messages,
    savedProductIds,
    savedArtisanIds,
    language,
    onSelectLanguage,
    onToggleSavedProduct,
    onToggleSavedArtisan,
    onInquiryCreated,
    onInquiryUpdated,
    onMessageSent,
  } = props;

  const t = TRANSLATIONS[language];
  const publishedProducts = useMemo(
    () => products.filter((p) => p.published),
    [products]
  );

  // Explore & AI search state
  const [searchQuery, setSearchQuery] = useState("");
  const [aiSearching, setAiSearching] = useState(false);
  const [aiResult, setAiResult] = useState<BuyerSearchResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<CraftCategory | "all">("all");
  const [maxPrice, setMaxPrice] = useState<number>(25000);
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc" | "moq_asc">("featured");

  // Supplier filter
  const [artisanStateFilter, setArtisanStateFilter] = useState("all");
  const [artisanCraftFilter, setArtisanCraftFilter] = useState<CraftCategory | "all">("all");

  // Quote modal state
  const [quoteProduct, setQuoteProduct] = useState<Product | null>(null);
  const [quoteQty, setQuoteQty] = useState(25);
  const [quotePrice, setQuotePrice] = useState(1200);
  const [quoteLocation, setQuoteLocation] = useState(buyerProfile.location || "Mumbai, Maharashtra");
  const [quoteDate, setQuoteDate] = useState("2027-01-25");
  const [quoteMsg, setQuoteMsg] = useState("");
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);

  // Quotation response modal / filter
  const [quoteTab, setQuoteTab] = useState<"all" | BuyerInquiry["status"]>("all");
  const [busyInquiryId, setBusyInquiryId] = useState<string | null>(null);

  // Messages state
  const [activeThreadArtisanId, setActiveThreadArtisanId] = useState<string>(
    artisans[0]?.id || ""
  );
  const [draftMessage, setDraftMessage] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);

  // Profile form state
  const [profileDraft, setProfileDraft] = useState<BuyerProfile>(buyerProfile);
  const [savingProfile, setSavingProfile] = useState(false);

  // Feedback banner
  const [banner, setBanner] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  function showNotice(kind: "ok" | "err", text: string) {
    setBanner({ kind, text });
    window.setTimeout(() => setBanner(null), 4200);
  }

  async function handleAISearch(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setAiResult(null);
      return;
    }
    setAiSearching(true);
    setAiError(null);
    try {
      const { result } = await api.buyerAISearch(q);
      setAiResult(result);
      if (result.suggestedCategory && result.suggestedCategory !== "all") {
        setCategoryFilter(result.suggestedCategory);
      }
      if (result.suggestedMaxPrice) {
        setMaxPrice(Math.max(500, result.suggestedMaxPrice));
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "AI search failed.");
    } finally {
      setAiSearching(false);
    }
  }

  function openQuoteModal(p: Product) {
    setQuoteProduct(p);
    setQuoteQty(Math.max(p.moq, 10));
    setQuotePrice(Math.round(p.price * 0.94));
    setQuoteLocation(buyerProfile.location || "Mumbai, Maharashtra");
    setQuoteMsg(
      `We are interested in sourcing ${Math.max(p.moq, 10)} units of ${p.titleEn} for ${buyerProfile.businessName}. Please confirm lead time and export-safe packaging.`
    );
  }

  async function submitQuote(e: React.FormEvent) {
    e.preventDefault();
    if (!quoteProduct) return;
    setQuoteSubmitting(true);
    try {
      const { inquiry } = await api.createInquiry({
        productId: quoteProduct.id,
        buyerName: buyerProfile.contactPerson,
        organization: buyerProfile.businessName,
        buyerType:
          buyerProfile.businessType === "exporter"
            ? "exporter"
            : buyerProfile.businessType === "institutional"
              ? "government_gem"
              : "b2b_retailer",
        quantity: quoteQty,
        offeredPricePerUnit: quotePrice,
        deliveryLocation: quoteLocation,
        requiredByDate: quoteDate,
        message: quoteMsg.trim() || `Bulk enquiry for ${quoteProduct.titleEn}`,
      });
      onInquiryCreated(inquiry);
      setQuoteProduct(null);
      showNotice("ok", `Quotation request sent to ${quoteProduct.artisanName}.`);
      onNavigate("/buyer/quotations");
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Could not send enquiry.");
    } finally {
      setQuoteSubmitting(false);
    }
  }

  async function handleBuyerRespond(
    inq: BuyerInquiry,
    status: BuyerInquiry["status"],
    note: string
  ) {
    setBusyInquiryId(inq.id);
    try {
      const { inquiry, createdOrder } = await api.respondInquiry(inq.id, {
        status,
        actor: "buyer",
        artisanResponse: note,
      });
      onInquiryUpdated(inquiry, createdOrder);
      showNotice(
        "ok",
        createdOrder
          ? `Order ${createdOrder.orderNumber} confirmed with ${inq.artisanName}.`
          : `Quotation updated to ${status}.`
      );
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Could not update quotation.");
    } finally {
      setBusyInquiryId(null);
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    const text = draftMessage.trim();
    if (!text || !activeThreadArtisanId) return;
    const artisan = artisans.find((a) => a.id === activeThreadArtisanId);
    setSendingMsg(true);
    try {
      const { message } = await api.sendMessage({
        artisanId: activeThreadArtisanId,
        artisanName: artisan?.name,
        buyerOrg: buyerProfile.businessName,
        senderRole: "buyer",
        senderName: buyerProfile.contactPerson,
        text,
        language,
      });
      onMessageSent(message);
      setDraftMessage("");
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Message failed to send.");
    } finally {
      setSendingMsg(false);
    }
  }

  async function handleTranslate(msg: ChatMessage) {
    setTranslatingId(msg.id);
    try {
      const res = await api.translateMessage(msg.text, language);
      setTranslations((prev) => ({ ...prev, [msg.id]: res.translatedText }));
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Translation failed.");
    } finally {
      setTranslatingId(null);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { buyerProfile: updated } = await api.updateBuyerProfile(profileDraft);
      onBuyerProfileUpdated(updated);
      showNotice("ok", "Organization profile saved.");
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  const filteredProducts = useMemo(() => {
    let list = publishedProducts.filter((p) => {
      if (aiResult && aiResult.matchedProductIds.length > 0) {
        if (!aiResult.matchedProductIds.includes(p.id)) return false;
      } else if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${p.titleEn} ${p.titleHi} ${p.category} ${p.state} ${p.cluster} ${p.tags.join(" ")} ${p.materials.join(" ")} ${p.artisanName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (p.price > maxPrice) return false;
      return true;
    });
    if (sortBy === "price_asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sortBy === "price_desc") list = [...list].sort((a, b) => b.price - a.price);
    if (sortBy === "moq_asc") list = [...list].sort((a, b) => a.moq - b.moq);
    return list;
  }, [publishedProducts, aiResult, searchQuery, categoryFilter, maxPrice, sortBy]);

  const activeProduct = selectedProductId
    ? products.find((p) => p.id === selectedProductId) || null
    : null;
  const activeProductArtisan = activeProduct
    ? artisans.find((a) => a.id === activeProduct.artisanId) || null
    : null;

  const states = useMemo(
    () => Array.from(new Set(artisans.map((a) => a.state))).sort(),
    [artisans]
  );

  const filteredArtisans = useMemo(
    () =>
      artisans.filter((a) => {
        if (artisanStateFilter !== "all" && a.state !== artisanStateFilter) return false;
        if (artisanCraftFilter !== "all" && a.craftFocus !== artisanCraftFilter) return false;
        return true;
      }),
    [artisans, artisanStateFilter, artisanCraftFilter]
  );

  const threadMessages = useMemo(
    () => messages.filter((m) => m.artisanId === activeThreadArtisanId),
    [messages, activeThreadArtisanId]
  );

  const pendingCounterCount = inquiries.filter((i) => i.status === "countered").length;
  const activeOrdersCount = orders.filter((o) => o.status !== "completed").length;
  const savedProducts = publishedProducts.filter((p) => savedProductIds.includes(p.id));
  const savedArtisans = artisans.filter((a) => savedArtisanIds.includes(a.id));

  const navItems: Array<{ id: BuyerRoute; label: string; path: string; icon: React.ReactNode; badge?: number }> = [
    { id: "dashboard", label: "Overview", path: "/buyer/dashboard", icon: <Home className="w-4 h-4" /> },
    { id: "explore", label: "Explore", path: "/buyer/explore", icon: <Search className="w-4 h-4" /> },
    { id: "artisans", label: "Artisans", path: "/buyer/artisans", icon: <Store className="w-4 h-4" /> },
    {
      id: "quotations",
      label: "Quotations",
      path: "/buyer/quotations",
      icon: <FileText className="w-4 h-4" />,
      badge: pendingCounterCount || undefined,
    },
    {
      id: "orders",
      label: "Orders",
      path: "/buyer/orders",
      icon: <ShoppingBag className="w-4 h-4" />,
      badge: activeOrdersCount || undefined,
    },
    { id: "messages", label: "Messages", path: "/buyer/messages", icon: <MessageSquare className="w-4 h-4" /> },
    { id: "saved", label: "Saved", path: "/buyer/saved", icon: <Bookmark className="w-4 h-4" /> },
    { id: "profile", label: "Org Profile", path: "/buyer/profile", icon: <Building2 className="w-4 h-4" /> },
  ];

  const filteredInquiries = inquiries.filter(
    (i) => quoteTab === "all" || i.status === quoteTab
  );

  return (
    <div className="pallet-bg min-h-screen text-pb-ink flex flex-col">
      {/* E-Commerce Top Navbar matching the landing page design */}
      <header className="sticky top-0 z-30 shadow-float">
        {/* Primary Bar: Logo | Search Bar | Language + Login + Signup */}
        <div className="pallet-glass border-x-0 border-t-0 text-pb-ink">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-3 sm:gap-5">
            {/* Top-left Logo */}
            <button
              type="button"
              onClick={() => onNavigate("/")}
              className="flex items-center gap-2.5 cursor-pointer shrink-0 rounded-full py-1 pr-2 hover:bg-pb-paper/60 transition-colors"
            >
              <BrandMark className="w-8 h-8" />
              <div className="text-left leading-tight">
                <p className="text-base font-bold text-pb-ink tracking-tight">KalaSetu</p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-pb-ink-muted">
                  Marketplace
                </p>
              </div>
            </button>

            {/* Centered E-Commerce Search Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (route !== "explore") onNavigate("/buyer/explore");
                handleAISearch();
              }}
              className="hidden md:flex flex-1 max-w-2xl items-stretch overflow-hidden rounded-full border border-pb-border bg-pb-paper shadow-card focus-within:ring-2 focus-within:ring-pb-zest"
              role="search"
            >
              <div className="relative flex-1 flex items-center">
                <input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (!e.target.value.trim()) setAiResult(null);
                  }}
                  placeholder="Search handmade crafts, textiles, pottery, artisans..."
                  aria-label="Search marketplace"
                  className="w-full h-10 pl-5 pr-8 bg-transparent text-sm text-pb-ink placeholder:text-pb-ink-muted focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setAiResult(null);
                    }}
                    aria-label="Clear search"
                    className="absolute right-2 p-1 text-pb-ink-muted hover:text-pb-ink cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={aiSearching}
                className="h-10 px-5 bg-pb-zest hover:opacity-90 text-[#0c1a3d] text-sm font-bold flex items-center gap-2 cursor-pointer shrink-0 transition-opacity disabled:opacity-70"
              >
                {aiSearching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>Search</span>
              </button>
            </form>

            {/* Right Controls: Languages (EN / HI / GU), Login, Signup */}
            <div className="ml-auto flex items-center gap-2 shrink-0">
              <div className="relative hidden sm:flex items-center">
                <Languages className="w-3.5 h-3.5 text-pb-ink-muted pointer-events-none absolute left-3" />
                <select
                  value={language}
                  onChange={(e) => onSelectLanguage(e.target.value as LanguageCode)}
                  aria-label="Interface language"
                  className="h-9 pl-8 pr-3 rounded-full bg-pb-paper hover:bg-pb-mist border border-pb-border text-xs font-semibold text-pb-ink cursor-pointer focus:outline-none focus:ring-2 focus:ring-pb-zest [&>option]:text-pb-ink [&>option]:bg-pb-paper"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeLabel}
                    </option>
                  ))}
                </select>
              </div>

              <PillButton
                variant="glass"
                size="sm"
                className="hidden sm:inline-flex"
                onClick={() => onNavigate("/login?role=buyer")}
              >
                Log in
              </PillButton>

              <PillButton
                variant="ink"
                size="sm"
                className="hidden sm:inline-flex"
                onClick={() => onNavigate("/register?role=buyer")}
              >
                Sign up
              </PillButton>
            </div>
          </div>

          {/* Mobile Search Bar Row */}
          <div className="md:hidden px-4 pb-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (route !== "explore") onNavigate("/buyer/explore");
                handleAISearch();
              }}
              className="flex items-stretch overflow-hidden rounded-full border border-pb-border bg-pb-paper shadow-card"
              role="search"
            >
              <input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (!e.target.value.trim()) setAiResult(null);
                }}
                placeholder="Search crafts, artisans, pottery..."
                aria-label="Search marketplace"
                className="flex-1 h-10 px-4 bg-transparent text-sm text-pb-ink placeholder:text-pb-ink-muted focus:outline-none"
              />
              <button
                type="submit"
                disabled={aiSearching}
                className="h-10 px-4 bg-pb-zest text-[#0c1a3d] text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-70"
              >
                {aiSearching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>Search</span>
              </button>
            </form>
          </div>
        </div>

        {/* Secondary Category / Section Navigation Strip */}
        <div className="bg-pb-paper border-b border-pb-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-11 flex items-center gap-1 overflow-x-auto no-scrollbar">
            <nav className="flex items-center gap-1" aria-label="Buyer navigation">
              {navItems.map((item) => {
                const active =
                  route === item.id ||
                  (route === "product-detail" && item.id === "explore");
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.path)}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                      active
                        ? "bg-pb-ink text-pb-paper"
                        : "text-pb-ink-muted hover:text-pb-ink hover:bg-pb-mist"
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    {item.badge ? (
                      <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-pb-zest text-[#0c1a3d] text-[10px] font-bold flex items-center justify-center">
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>

            {/* Mobile Language Selector */}
            <div className="sm:hidden ml-auto pl-2 shrink-0">
              <select
                value={language}
                onChange={(e) => onSelectLanguage(e.target.value as LanguageCode)}
                aria-label="Interface language"
                className="h-8 px-2.5 rounded-full bg-pb-mist border border-pb-border text-xs font-semibold text-pb-ink cursor-pointer"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* Feedback Banner */}
      {banner && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div
            className={`px-4 py-3 rounded-2xl text-sm font-medium flex items-center justify-between gap-3 ${
              banner.kind === "ok"
                ? "bg-emerald-50 border border-emerald-200 text-emerald-900"
                : "bg-red-50 border border-red-200 text-red-900"
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="p-1 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 lg:pb-12">
        {/* 1. BUYER DASHBOARD */}
        {route === "dashboard" && (
          <div className="space-y-8">
            <section className="hero-radial-glow rounded-[28px] border border-hairline bg-white p-6 sm:p-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                  Direct Cluster Sourcing · Demo Marketplace
                </p>
                <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-ink">
                  Source verified handmade lots for {buyerProfile.businessName}.
                </h1>
                <p className="text-sm sm:text-base text-ink-muted">
                  Describe what you need in plain English—bulk quantities, price ceiling, or craft region—and compare transparent artisan quotes directly.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onNavigate("/buyer/explore");
                    handleAISearch();
                  }}
                  className="pt-2 flex flex-col sm:flex-row gap-2.5 max-w-xl"
                >
                  <div className="flex-1 relative">
                    <Sparkles className="w-4 h-4 text-brand absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder='Try "brass lamps under ₹3000" or "handwoven shawls"'
                      className="w-full h-12 pl-10 pr-4 rounded-2xl bg-bg border border-hairline text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-12 px-6 rounded-2xl bg-brand hover:bg-brand-hover text-white text-sm font-semibold cursor-pointer shrink-0"
                  >
                    AI Search
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-2 gap-3 shrink-0 lg:w-72">
                <div className="rounded-2xl bg-bg p-4 border border-hairline">
                  <p className="text-xs text-ink-muted">Open Quotes</p>
                  <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                    {inquiries.filter((i) => i.status === "new" || i.status === "countered").length}
                  </p>
                </div>
                <div className="rounded-2xl bg-bg p-4 border border-hairline">
                  <p className="text-xs text-ink-muted">Active Orders</p>
                  <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                    {activeOrdersCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-bg p-4 border border-hairline">
                  <p className="text-xs text-ink-muted">Saved Lots</p>
                  <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                    {savedProductIds.length}
                  </p>
                </div>
                <div className="rounded-2xl bg-bg p-4 border border-hairline">
                  <p className="text-xs text-ink-muted">Live Catalog</p>
                  <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                    {publishedProducts.length}
                  </p>
                </div>
              </div>
            </section>

            {/* Quick Category Pills */}
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-lg font-bold text-ink">Browse by Craft</h2>
                <button
                  type="button"
                  onClick={() => onNavigate("/buyer/explore")}
                  className="text-xs font-semibold text-brand hover:underline cursor-pointer"
                >
                  View all {publishedProducts.length} listings
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {BUYER_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setCategoryFilter(c.id);
                      setAiResult(null);
                      onNavigate("/buyer/explore");
                    }}
                    className="soft-card p-4 text-left hover:border-brand/50 transition-all cursor-pointer"
                  >
                    <p className="text-sm font-semibold text-ink">{c.label}</p>
                    <p className="text-xs text-ink-muted mt-1">
                      {c.id === "all"
                        ? publishedProducts.length
                        : publishedProducts.filter((p) => p.category === c.id).length}{" "}
                      lots
                    </p>
                  </button>
                ))}
              </div>
            </section>

            {/* Featured Lots */}
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-ink">Featured Handmade Lots</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {publishedProducts.slice(0, 6).map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    saved={savedProductIds.includes(p.id)}
                    onToggleSave={() => onToggleSavedProduct(p.id)}
                    onOpen={() => onNavigate(`/buyer/products/${p.id}`)}
                    onQuote={() => openQuoteModal(p)}
                  />
                ))}
              </div>
            </section>

            {/* Counter-offers needing attention */}
            {pendingCounterCount > 0 && (
              <section className="soft-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-ink">
                    Counter-offers awaiting your decision ({pendingCounterCount})
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate("/buyer/quotations")}
                    className="text-xs font-semibold text-brand cursor-pointer"
                  >
                    Open quotations
                  </button>
                </div>
                <div className="divide-y divide-hairline">
                  {inquiries
                    .filter((i) => i.status === "countered")
                    .map((inq) => (
                      <div
                        key={inq.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">
                            {inq.productTitle} · {inq.artisanName}
                          </p>
                          <p className="text-xs text-ink-muted">
                            Qty {inq.quantity} · Counter ₹
                            {(inq.counterPricePerUnit || inq.offeredPricePerUnit).toLocaleString("en-IN")}
                            /unit
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleBuyerRespond(
                              inq,
                              "accepted",
                              `Accepted counter-offer of ₹${inq.counterPricePerUnit || inq.offeredPricePerUnit}/unit.`
                            )
                          }
                          disabled={busyInquiryId === inq.id}
                          className="h-9 px-4 rounded-xl bg-success text-white text-xs font-semibold cursor-pointer shrink-0 disabled:opacity-60"
                        >
                          Accept & Place Order
                        </button>
                      </div>
                    ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* 2. EXPLORE MARKETPLACE */}
        {route === "explore" && (
          <div className="space-y-6">
            <div className="soft-card p-5 sm:p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-ink">Explore Marketplace</h1>
                </div>
                {(aiResult || searchQuery || categoryFilter !== "all" || maxPrice < 25000) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setAiResult(null);
                      setAiError(null);
                      setCategoryFilter("all");
                      setMaxPrice(25000);
                    }}
                    className="text-xs font-semibold text-brand hover:underline cursor-pointer self-start md:self-auto"
                  >
                    Clear all filters
                  </button>
                )}
              </div>

              {aiError && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  {aiError}
                </div>
              )}

              {aiResult && (
                <div className="p-3.5 rounded-2xl bg-brand-soft/70 border border-brand/20 text-xs text-ink flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong className="text-brand">Search Match:</strong>{" "}
                    {aiResult.interpretedIntent}
                  </span>
                  <span className="font-mono text-ink-muted">
                    {aiResult.matchedProductIds.length} matched
                  </span>
                </div>
              )}

              {/* Filters Row */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-hairline">
                <div className="flex flex-wrap items-center gap-1.5">
                  {BUYER_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategoryFilter(c.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        categoryFilter === c.id
                          ? "bg-ink text-white"
                          : "bg-bg text-ink-muted hover:text-ink"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="flex items-center gap-2 text-ink-muted">
                    <span>Max ₹{maxPrice.toLocaleString("en-IN")}</span>
                    <input
                      type="range"
                      min={500}
                      max={25000}
                      step={500}
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(Number(e.target.value))}
                      className="w-24 accent-brand cursor-pointer"
                    />
                  </label>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="h-9 px-2.5 rounded-xl bg-bg border border-hairline text-xs font-semibold text-ink cursor-pointer"
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="moq_asc">Lowest MOQ</option>
                  </select>
                </div>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <EmptyState
                title="No matching handmade lots found"
                description="Try broadening your price ceiling, clearing the category filter, or describing another craft."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setAiResult(null);
                      setCategoryFilter("all");
                      setMaxPrice(25000);
                    }}
                    className="h-10 px-5 rounded-xl bg-brand text-white text-xs font-semibold cursor-pointer"
                  >
                    Reset Filters
                  </button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    saved={savedProductIds.includes(p.id)}
                    onToggleSave={() => onToggleSavedProduct(p.id)}
                    onOpen={() => onNavigate(`/buyer/products/${p.id}`)}
                    onQuote={() => openQuoteModal(p)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. PRODUCT DETAIL PAGE (SPLIT) */}
        {route === "product-detail" && (
          <div className="space-y-6">
            <button
              type="button"
              onClick={() => onNavigate("/buyer/explore")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Explore
            </button>

            {!activeProduct ? (
              <EmptyState
                title="Product not found"
                description="This listing may have been removed or unpublished."
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-6 space-y-4">
                  <div className="soft-card overflow-hidden bg-white">
                    <ImageWithFallback
                      src={activeProduct.imageUrl}
                      alt={activeProduct.titleEn}
                      className="w-full aspect-[4/3] object-cover"
                    />
                  </div>
                  <div className="soft-card p-5 space-y-3">
                    <h3 className="text-sm font-bold text-ink">Specifications & Compliance</h3>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <SpecRow label="HSN Code" value={activeProduct.hsnCode} mono />
                      <SpecRow label="GeM Category" value={activeProduct.gemCategory} />
                      <SpecRow label="Materials" value={activeProduct.materials.join(", ")} />
                      <SpecRow label="Dimensions" value={activeProduct.dimensions || "Standard craft size"} />
                      <SpecRow label="Lead Time" value={`${activeProduct.productionDays || 10} days`} />
                      <SpecRow label="Origin" value={`${activeProduct.cluster}, ${activeProduct.state}`} />
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 space-y-5">
                  <div className="soft-card p-6 sm:p-7 space-y-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                          {t.categories[activeProduct.category]} · SKU {activeProduct.sku}
                        </p>
                        <h1 className="text-2xl sm:text-3xl font-bold text-ink leading-tight">
                          {activeProduct.titleEn}
                        </h1>
                        <p className="text-sm text-ink-muted">{activeProduct.titleHi}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSavedProduct(activeProduct.id)}
                        className={`p-2.5 rounded-xl border cursor-pointer shrink-0 ${
                          savedProductIds.includes(activeProduct.id)
                            ? "bg-brand-soft border-brand text-brand"
                            : "bg-bg border-hairline text-ink-muted hover:text-ink"
                        }`}
                        aria-label="Save product"
                      >
                        <Bookmark className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-4 p-4 rounded-2xl bg-bg border border-hairline">
                      <div>
                        <p className="text-xs text-ink-muted">Wholesale unit price</p>
                        <p className="text-3xl font-bold font-mono tabular-nums text-ink">
                          ₹{activeProduct.price.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div className="text-right text-xs text-ink-muted space-y-0.5 tabular-nums">
                        <p>
                          MOQ: <strong className="text-ink">{activeProduct.moq} units</strong>
                        </p>
                        <p>
                          Ready stock: <strong className="text-success">{activeProduct.stock} units</strong>
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-ink leading-relaxed">{activeProduct.descriptionEn}</p>

                    {activeProduct.bulletsEn.length > 0 && (
                      <ul className="space-y-2 text-sm text-ink-muted">
                        {activeProduct.bulletsEn.map((b, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <Check className="w-4 h-4 text-success shrink-0 mt-0.5" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Bulk tier preview */}
                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      {[
                        { qty: `${activeProduct.moq}+`, disc: 0 },
                        { qty: "25+", disc: 6 },
                        { qty: "100+", disc: 12 },
                      ].map((tier) => (
                        <div key={tier.qty} className="p-3 rounded-xl bg-bg border border-hairline">
                          <p className="text-ink-muted font-medium">{tier.qty} units</p>
                          <p className="font-mono font-bold text-ink mt-0.5 tabular-nums">
                            ₹{Math.round(activeProduct.price * (1 - tier.disc / 100)).toLocaleString("en-IN")}
                          </p>
                          {tier.disc > 0 && (
                            <p className="text-[10px] font-semibold text-success mt-0.5">
                              -{tier.disc}% bulk
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => openQuoteModal(activeProduct)}
                        className="flex-1 h-12 px-6 rounded-2xl bg-brand hover:bg-brand-hover text-white text-sm font-semibold cursor-pointer"
                      >
                        Request Bulk Quotation
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveThreadArtisanId(activeProduct.artisanId);
                          onNavigate("/buyer/messages");
                        }}
                        className="h-12 px-5 rounded-2xl border border-hairline bg-white hover:bg-panel text-sm font-semibold text-ink flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>Message Artisan</span>
                      </button>
                    </div>
                  </div>

                  {/* Artisan card */}
                  {activeProductArtisan && (
                    <div className="soft-card p-5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <ImageWithFallback
                          src={activeProductArtisan.avatarUrl}
                          alt={activeProductArtisan.name}
                          className="w-12 h-12 rounded-2xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-ink truncate">
                              {activeProductArtisan.name}
                            </p>
                            {activeProductArtisan.verifiedStatus === "verified" && (
                              <ShieldCheck className="w-4 h-4 text-success shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-ink-muted truncate">
                            {activeProductArtisan.cluster}, {activeProductArtisan.state} ·{" "}
                            {activeProductArtisan.productionCapacity}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSavedArtisan(activeProductArtisan.id)}
                        className="h-9 px-3.5 rounded-xl border border-hairline bg-bg text-xs font-semibold text-ink cursor-pointer shrink-0"
                      >
                        {savedArtisanIds.includes(activeProductArtisan.id) ? "Saved" : "Follow"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. SUPPLIER / ARTISAN DIRECTORY */}
        {route === "artisans" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-ink">Artisan Supplier Directory</h1>
                <p className="text-xs text-ink-muted mt-0.5">
                  Connect directly with craft clusters across India. Verification badges represent demo moderation state.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={artisanStateFilter}
                  onChange={(e) => setArtisanStateFilter(e.target.value)}
                  className="h-10 px-3 rounded-xl bg-white border border-hairline text-xs font-semibold text-ink cursor-pointer"
                >
                  <option value="all">All States</option>
                  {states.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <select
                  value={artisanCraftFilter}
                  onChange={(e) => setArtisanCraftFilter(e.target.value as CraftCategory | "all")}
                  className="h-10 px-3 rounded-xl bg-white border border-hairline text-xs font-semibold text-ink cursor-pointer"
                >
                  {BUYER_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredArtisans.map((art) => {
                const count = publishedProducts.filter((p) => p.artisanId === art.id).length;
                const saved = savedArtisanIds.includes(art.id);
                return (
                  <div key={art.id} className="soft-card p-5 flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ImageWithFallback
                          src={art.avatarUrl}
                          alt={art.name}
                          className="w-14 h-14 rounded-2xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-base font-bold text-ink truncate">{art.name}</p>
                          <p className="text-xs text-ink-muted flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 shrink-0" />
                            {art.cluster}, {art.state}
                          </p>
                          <div className="mt-1">
                            <StatusLabel status={art.verifiedStatus} />
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSavedArtisan(art.id)}
                        className={`p-2 rounded-xl border cursor-pointer ${
                          saved
                            ? "bg-brand-soft border-brand text-brand"
                            : "bg-bg border-hairline text-ink-muted"
                        }`}
                        aria-label="Save artisan"
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-ink-muted leading-relaxed line-clamp-3">
                      {art.bio}
                    </p>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-bg p-3 rounded-xl border border-hairline">
                      <div>
                        <p className="text-ink-muted">Capacity</p>
                        <p className="font-semibold text-ink truncate">{art.productionCapacity}</p>
                      </div>
                      <div>
                        <p className="text-ink-muted">Listings</p>
                        <p className="font-semibold text-ink">{count} active lots</p>
                      </div>
                    </div>

                    <div className="flex gap-2 mt-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryFilter(art.craftFocus);
                          setSearchQuery(art.name);
                          setAiResult(null);
                          onNavigate("/buyer/explore");
                        }}
                        className="flex-1 h-10 rounded-xl bg-brand-soft text-brand text-xs font-semibold cursor-pointer"
                      >
                        View Catalog
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveThreadArtisanId(art.id);
                          onNavigate("/buyer/messages");
                        }}
                        className="h-10 px-4 rounded-xl border border-hairline bg-white text-xs font-semibold text-ink cursor-pointer"
                      >
                        Chat
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 5. QUOTATIONS & NEGOTIATION */}
        {route === "quotations" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-ink">Bulk Quotations</h1>
                <p className="text-xs text-ink-muted mt-0.5">
                  Review artisan responses and counter-offers. Accepting creates a confirmed order synced with the Seller workspace.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["all", "new", "countered", "accepted", "declined"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setQuoteTab(tab)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize cursor-pointer ${
                      quoteTab === tab
                        ? "bg-ink text-white"
                        : "bg-white border border-hairline text-ink-muted hover:text-ink"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {filteredInquiries.length === 0 ? (
              <EmptyState
                title="No quotations in this view"
                description="Browse handmade lots and submit a bulk quotation request to begin negotiation."
                action={
                  <button
                    type="button"
                    onClick={() => onNavigate("/buyer/explore")}
                    className="h-10 px-5 rounded-xl bg-brand text-white text-xs font-semibold cursor-pointer"
                  >
                    Explore Products
                  </button>
                }
              />
            ) : (
              <div className="space-y-4">
                {filteredInquiries.map((inq) => (
                  <div key={inq.id} className="soft-card p-5 sm:p-6 space-y-4">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        <ImageWithFallback
                          src={inq.productImage}
                          alt={inq.productTitle}
                          className="w-16 h-16 rounded-2xl object-cover shrink-0"
                        />
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-base font-bold text-ink">{inq.productTitle}</p>
                            <StatusLabel status={inq.status} />
                          </div>
                          <p className="text-xs text-ink-muted">
                            Supplier: <strong className="text-ink">{inq.artisanName}</strong> · Qty{" "}
                            <strong className="font-mono text-ink">{inq.quantity}</strong> · Offer{" "}
                            <strong className="font-mono text-ink">
                              ₹{inq.offeredPricePerUnit.toLocaleString("en-IN")}
                            </strong>
                            {inq.counterPricePerUnit ? (
                              <>
                                {" "}
                                · Counter{" "}
                                <strong className="font-mono text-brand">
                                  ₹{inq.counterPricePerUnit.toLocaleString("en-IN")}
                                </strong>
                              </>
                            ) : null}
                          </p>
                          <p className="text-xs text-ink-muted">{inq.message}</p>
                        </div>
                      </div>

                      {inq.status === "countered" && (
                        <div className="flex flex-wrap gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={busyInquiryId === inq.id}
                            onClick={() =>
                              handleBuyerRespond(
                                inq,
                                "accepted",
                                `Accepted counter-offer of ₹${inq.counterPricePerUnit || inq.offeredPricePerUnit}/unit.`
                              )
                            }
                            className="h-9 px-4 rounded-xl bg-success text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                          >
                            Accept Counter
                          </button>
                          <button
                            type="button"
                            disabled={busyInquiryId === inq.id}
                            onClick={() =>
                              handleBuyerRespond(inq, "declined", "Declined counter-offer.")
                            }
                            className="h-9 px-4 rounded-xl border border-hairline bg-white text-xs font-semibold text-ink-muted cursor-pointer disabled:opacity-60"
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </div>

                    {inq.history && inq.history.length > 0 && (
                      <div className="pt-3 border-t border-hairline space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                          Negotiation Timeline
                        </p>
                        {inq.history.map((ev, i) => (
                          <div key={i} className="text-xs text-ink-muted flex flex-wrap gap-x-2">
                            <span className="font-semibold text-ink capitalize">{ev.actor}</span>
                            <span>{ev.action}</span>
                            {ev.pricePerUnit ? (
                              <span className="font-mono text-brand">
                                ₹{ev.pricePerUnit.toLocaleString("en-IN")}/unit
                              </span>
                            ) : null}
                            {ev.note ? <span>— {ev.note}</span> : null}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 6. ORDERS & TIMELINE */}
        {route === "orders" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-ink">Confirmed Orders</h1>
              <p className="text-xs text-ink-muted mt-0.5">
                Live production and shipping progress synced directly with artisan updates.
              </p>
            </div>

            {orders.length === 0 ? (
              <EmptyState
                title="No orders yet"
                description="Once you and an artisan accept a quotation, your confirmed order appears here."
              />
            ) : (
              <div className="space-y-4">
                {orders.map((ord) => {
                  const activeIdx = ORDER_STEPS.indexOf(ord.status);
                  return (
                    <div key={ord.id} className="soft-card p-5 sm:p-6 space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4 min-w-0">
                          <ImageWithFallback
                            src={ord.productImage}
                            alt={ord.productTitle}
                            className="w-16 h-16 rounded-2xl object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-brand">
                                {ord.orderNumber}
                              </span>
                              <StatusLabel status={ord.status} />
                            </div>
                            <p className="text-base font-bold text-ink truncate mt-0.5">
                              {ord.productTitle}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {ord.artisanName} · {ord.quantity} units · {ord.deliveryLocation}
                            </p>
                          </div>
                        </div>
                        <div className="text-left sm:text-right shrink-0">
                          <p className="text-xs text-ink-muted">Total Value</p>
                          <p className="text-xl font-bold font-mono tabular-nums text-ink">
                            ₹{ord.totalAmount.toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>

                      {/* Visual Order Progress Timeline */}
                      <div className="grid grid-cols-4 gap-2 pt-2">
                        {ORDER_STEPS.map((st, idx) => {
                          const done = idx <= activeIdx;
                          return (
                            <div key={st} className="space-y-1.5">
                              <div
                                className={`h-2 rounded-full transition-colors ${
                                  done ? "bg-success" : "bg-hairline"
                                }`}
                              />
                              <p
                                className={`text-[11px] font-semibold capitalize ${
                                  done ? "text-ink" : "text-ink-muted"
                                }`}
                              >
                                {st.replace("_", " ")}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 7. SHARED TRANSLATED MESSAGES */}
        {route === "messages" && (
          <div className="soft-card overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px]">
            <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-hairline bg-bg/60 p-3 space-y-1.5">
              <p className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
                Artisan Threads
              </p>
              {artisans.map((art) => {
                const count = messages.filter((m) => m.artisanId === art.id).length;
                const active = activeThreadArtisanId === art.id;
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => setActiveThreadArtisanId(art.id)}
                    className={`w-full p-3 rounded-2xl text-left flex items-center gap-3 cursor-pointer transition-colors ${
                      active ? "bg-white border border-hairline shadow-xs" : "hover:bg-white/60"
                    }`}
                  >
                    <ImageWithFallback
                      src={art.avatarUrl}
                      alt={art.name}
                      className="w-10 h-10 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink truncate">{art.name}</p>
                      <p className="text-xs text-ink-muted truncate">
                        {art.cluster} · {count} msgs
                      </p>
                    </div>
                  </button>
                );
              })}
            </aside>

            <section className="md:col-span-8 flex flex-col">
              <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-ink">
                    {artisans.find((a) => a.id === activeThreadArtisanId)?.name || "Select Artisan"}
                  </p>
                  <p className="text-xs text-ink-muted">
                    Use Gemini Translate on any message to read it in {LANGUAGES.find((l) => l.code === language)?.englishName}.
                  </p>
                </div>
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[400px]">
                {threadMessages.length === 0 ? (
                  <p className="text-sm text-ink-muted text-center py-12">
                    Start a conversation about lead times, custom colors, or packaging.
                  </p>
                ) : (
                  threadMessages.map((msg) => {
                    const mine = msg.senderRole === "buyer";
                    const translated = translations[msg.id];
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${mine ? "items-end" : "items-start"} gap-1`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                            mine
                              ? "bg-brand text-white"
                              : "bg-bg border border-hairline text-ink"
                          }`}
                        >
                          <p className={`text-[10px] font-semibold mb-1 ${mine ? "text-white/80" : "text-ink-muted"}`}>
                            {msg.senderName}
                          </p>
                          <p>{msg.text}</p>
                          {translated && (
                            <p className={`mt-2 pt-2 border-t text-xs ${mine ? "border-white/25 text-white/90" : "border-hairline text-brand"}`}>
                              {translated}
                            </p>
                          )}
                        </div>
                        {!mine && !translated && (
                          <button
                            type="button"
                            onClick={() => handleTranslate(msg)}
                            disabled={translatingId === msg.id}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline cursor-pointer px-1"
                          >
                            <Languages className="w-3 h-3" />
                            <span>{translatingId === msg.id ? "Translating..." : "Translate"}</span>
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleSendMessage}
                className="p-4 border-t border-hairline flex items-center gap-2.5"
              >
                <input
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                  placeholder="Write a message to this artisan..."
                  className="flex-1 h-11 px-4 rounded-2xl bg-bg border border-hairline text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25"
                />
                <button
                  type="submit"
                  disabled={sendingMsg || !draftMessage.trim()}
                  className="h-11 px-5 rounded-2xl bg-brand text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </form>
            </section>
          </div>
        )}

        {/* 8. SAVED PRODUCTS & ARTISANS */}
        {route === "saved" && (
          <div className="space-y-8">
            <h1 className="text-2xl font-bold text-ink">Saved Shortlist</h1>

            <section className="space-y-4">
              <h2 className="text-base font-bold text-ink">
                Saved Products ({savedProducts.length})
              </h2>
              {savedProducts.length === 0 ? (
                <EmptyState
                  title="No saved products yet"
                  description="Bookmark handmade listings while exploring to compare them here."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {savedProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      saved
                      onToggleSave={() => onToggleSavedProduct(p.id)}
                      onOpen={() => onNavigate(`/buyer/products/${p.id}`)}
                      onQuote={() => openQuoteModal(p)}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <h2 className="text-base font-bold text-ink">
                Followed Artisans ({savedArtisans.length})
              </h2>
              {savedArtisans.length === 0 ? (
                <EmptyState
                  title="No followed artisans yet"
                  description="Follow artisan clusters in the Supplier Directory to keep them handy."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {savedArtisans.map((a) => (
                    <div key={a.id} className="soft-card p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ImageWithFallback
                          src={a.avatarUrl}
                          alt={a.name}
                          className="w-12 h-12 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-ink truncate">{a.name}</p>
                          <p className="text-xs text-ink-muted truncate">
                            {a.cluster}, {a.state}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSavedArtisan(a.id)}
                        className="text-xs font-semibold text-brand cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* 9. BUYER ORGANIZATION PROFILE */}
        {route === "profile" && (
          <form onSubmit={handleSaveProfile} className="max-w-2xl soft-card p-6 sm:p-8 space-y-5">
            <div>
              <h1 className="text-2xl font-bold text-ink">Organization Profile</h1>
              <p className="text-xs text-ink-muted mt-0.5">
                Used to pre-fill bulk quotation requests and display your sourcing credentials to artisans.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-xs font-semibold text-ink-muted">
                <span>Business Name</span>
                <input
                  value={profileDraft.businessName}
                  onChange={(e) =>
                    setProfileDraft((d) => ({ ...d, businessName: e.target.value }))
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-bg border border-hairline text-sm text-ink font-normal"
                />
              </label>
              <label className="space-y-1.5 text-xs font-semibold text-ink-muted">
                <span>Contact Person</span>
                <input
                  value={profileDraft.contactPerson}
                  onChange={(e) =>
                    setProfileDraft((d) => ({ ...d, contactPerson: e.target.value }))
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-bg border border-hairline text-sm text-ink font-normal"
                />
              </label>
              <label className="space-y-1.5 text-xs font-semibold text-ink-muted">
                <span>Business Type</span>
                <select
                  value={profileDraft.businessType}
                  onChange={(e) =>
                    setProfileDraft((d) => ({
                      ...d,
                      businessType: e.target.value as BuyerProfile["businessType"],
                    }))
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-bg border border-hairline text-sm text-ink font-normal"
                >
                  <option value="retailer">Retailer</option>
                  <option value="wholesaler">Wholesaler</option>
                  <option value="exporter">Exporter</option>
                  <option value="hospitality">Hospitality</option>
                  <option value="institutional">Institutional / GeM</option>
                </select>
              </label>
              <label className="space-y-1.5 text-xs font-semibold text-ink-muted">
                <span>Location</span>
                <input
                  value={profileDraft.location}
                  onChange={(e) =>
                    setProfileDraft((d) => ({ ...d, location: e.target.value }))
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-bg border border-hairline text-sm text-ink font-normal"
                />
              </label>
              <label className="space-y-1.5 text-xs font-semibold text-ink-muted">
                <span>Sourcing Category</span>
                <input
                  value={profileDraft.businessCategory}
                  onChange={(e) =>
                    setProfileDraft((d) => ({ ...d, businessCategory: e.target.value }))
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-bg border border-hairline text-sm text-ink font-normal"
                />
              </label>
              <label className="space-y-1.5 text-xs font-semibold text-ink-muted">
                <span>Expected Monthly Volume</span>
                <input
                  value={profileDraft.expectedMonthlyQty}
                  onChange={(e) =>
                    setProfileDraft((d) => ({ ...d, expectedMonthlyQty: e.target.value }))
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-bg border border-hairline text-sm text-ink font-normal"
                />
              </label>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={savingProfile}
                className="h-11 px-6 rounded-2xl bg-brand text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {savingProfile ? "Saving..." : "Save Changes"}
              </button>
              <button
                type="button"
                onClick={() => onNavigate("/admin")}
                className="h-11 px-5 rounded-2xl border border-hairline bg-white text-sm font-semibold text-ink cursor-pointer"
              >
                Admin Console
              </button>
            </div>
          </form>
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 glass-panel border-t border-hairline grid grid-cols-5 px-1 py-1.5">
        {navItems.slice(0, 5).map((item) => {
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.path)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-semibold cursor-pointer ${
                active ? "text-brand bg-brand-soft/60" : "text-ink-muted"
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Request Quotation Modal */}
      {quoteProduct && (
        <div className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={submitQuote}
            className="w-full sm:max-w-lg bg-white sm:rounded-[28px] rounded-t-[28px] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink">Request Bulk Quotation</h2>
                <p className="text-xs text-ink-muted">
                  {quoteProduct.titleEn} · {quoteProduct.artisanName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuoteProduct(null)}
                className="p-2 rounded-xl hover:bg-bg cursor-pointer"
                aria-label="Close quote form"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-semibold text-ink-muted">
                <span>Quantity (MOQ {quoteProduct.moq})</span>
                <input
                  type="number"
                  min={1}
                  value={quoteQty}
                  onChange={(e) => setQuoteQty(Math.max(1, Number(e.target.value)))}
                  className="w-full h-11 px-3 rounded-xl bg-bg border border-hairline font-mono text-sm text-ink"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-ink-muted">
                <span>Target Price / Unit (₹)</span>
                <input
                  type="number"
                  min={50}
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(Math.max(50, Number(e.target.value)))}
                  className="w-full h-11 px-3 rounded-xl bg-bg border border-hairline font-mono text-sm text-ink"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-ink-muted">
                <span>Delivery Location</span>
                <input
                  value={quoteLocation}
                  onChange={(e) => setQuoteLocation(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-bg border border-hairline text-sm text-ink font-normal"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-ink-muted">
                <span>Required By</span>
                <input
                  type="date"
                  value={quoteDate}
                  onChange={(e) => setQuoteDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-bg border border-hairline text-sm text-ink font-normal"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs font-semibold text-ink-muted">
              <span>Message to Artisan</span>
              <textarea
                rows={3}
                value={quoteMsg}
                onChange={(e) => setQuoteMsg(e.target.value)}
                className="w-full p-3 rounded-xl bg-bg border border-hairline text-sm text-ink font-normal"
              />
            </label>

            <div className="flex items-center justify-between pt-2 text-xs text-ink-muted">
              <span>
                Est. Total:{" "}
                <strong className="font-mono text-ink text-sm">
                  ₹{(quoteQty * quotePrice).toLocaleString("en-IN")}
                </strong>
              </span>
              <button
                type="submit"
                disabled={quoteSubmitting}
                className="h-11 px-6 rounded-2xl bg-brand hover:bg-brand-hover text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {quoteSubmitting ? "Sending..." : "Send Request"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function ProductCard({
  product,
  saved,
  onToggleSave,
  onOpen,
  onQuote,
}: {
  product: Product;
  saved: boolean;
  onToggleSave: () => void;
  onOpen: () => void;
  onQuote: () => void;
}) {
  return (
    <article className="soft-card overflow-hidden flex flex-col group">
      <div className="relative overflow-hidden bg-panel">
        <button type="button" onClick={onOpen} className="block w-full cursor-pointer">
          <ImageWithFallback
            src={product.imageUrl}
            alt={product.titleEn}
            className="w-full aspect-[4/3] object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        </button>
        <button
          type="button"
          onClick={onToggleSave}
          aria-label="Save listing"
          className={`absolute top-3 right-3 w-9 h-9 rounded-xl flex items-center justify-center backdrop-blur-md border transition-colors cursor-pointer ${
            saved
              ? "bg-brand text-white border-brand"
              : "bg-white/90 text-ink border-white/60 hover:bg-white"
          }`}
        >
          <Bookmark className="w-4 h-4" />
        </button>
        <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-[11px] font-semibold text-ink">
          MOQ {product.moq}
        </span>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3">
        <button type="button" onClick={onOpen} className="text-left space-y-1 cursor-pointer">
          <p className="text-[11px] font-semibold text-brand uppercase tracking-wider">
            {product.state} · {product.category}
          </p>
          <h3 className="text-base font-bold text-ink leading-snug line-clamp-2">
            {product.titleEn}
          </h3>
          <p className="text-xs text-ink-muted truncate">{product.artisanName}</p>
        </button>

        <div className="mt-auto pt-3 border-t border-hairline flex items-center justify-between gap-2">
          <div>
            <p className="font-mono text-lg font-bold tabular-nums text-ink">
              ₹{product.price.toLocaleString("en-IN")}
            </p>
            <p className="text-[10px] text-ink-muted flex items-center gap-1">
              <Package className="w-3 h-3" /> {product.stock} in stock
            </p>
          </div>
          <button
            type="button"
            onClick={onQuote}
            className="h-9 px-3.5 rounded-xl bg-brand-soft hover:bg-brand text-brand hover:text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Request Quote
          </button>
        </div>
      </div>
    </article>
  );
}

function SpecRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="p-3 rounded-xl bg-bg border border-hairline">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
        {label}
      </p>
      <p className={`text-xs font-semibold text-ink mt-0.5 break-words ${mono ? "font-mono" : ""}`}>
        {value}
      </p>
    </div>
  );
}
