import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Bookmark,
  Building2,
  Check,
  Heart,
  Languages,
  Loader2,
  MapPin,
  MessageSquare,
  Package,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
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
  UserRole,
} from "../../types/index.ts";
import { useAuth } from "../../context/AuthContext.tsx";
import { ImageWithFallback } from "../ImageWithFallback.tsx";
import { PillButton } from "../landing/PalletUI.tsx";
import { BrandMark } from "../ui/BrandMark.tsx";
import { EmptyState, StatusLabel } from "../ui/SharedUI.tsx";
import { ThemeToggle, type ThemeMode } from "../ui/ThemeToggle.tsx";
import { UserProfileMenu } from "../ui/UserProfileMenu.tsx";
import {
  BUYER_CATEGORY_LIST,
  DEMO_SUPPLEMENT_PRODUCTS,
  getCategoryBySlug,
  productMatchesCategory,
  productMatchesSubcategory,
  resolveCategorySlug,
  type CatalogProduct,
} from "./buyerData.ts";
import { BuyerFooter } from "./BuyerFooter.tsx";
import { CategoryDrawer } from "./CategoryDrawer.tsx";
import { CategoriesGridPage, CategorySection } from "./CategorySection.tsx";
import { FilterSidebar } from "./FilterSidebar.tsx";
import { ProfileDropdown } from "./ProfileDropdown.tsx";
import { PromotionalCarousel } from "./PromotionalCarousel.tsx";
import { SecondaryNavbar } from "./SecondaryNavbar.tsx";

export type BuyerRoute =
  | "dashboard"
  | "categories"
  | "category"
  | "explore"
  | "product-detail"
  | "artisans"
  | "quotations"
  | "orders"
  | "messages"
  | "saved"
  | "profile"
  | "settings";

interface BuyerAppProps {
  route: BuyerRoute;
  selectedProductId?: string;
  selectedCategorySlug?: string;
  onNavigate: (path: string) => void;
  selectedRole: UserRole;
  onLogout: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  buyerProfile: BuyerProfile;
  onBuyerProfileUpdated: (profile: BuyerProfile) => void;
  artisans: Artisan[];
  products: Product[];
  inquiries: BuyerInquiry[];
  orders: MarketplaceOrder[];
  messages: ChatMessage[];
  ownArtisanId?: string;
  savedProductIds: string[];
  savedArtisanIds: string[];
  language: LanguageCode;
  onSelectLanguage: (lang: LanguageCode) => void;
  onToggleSavedProduct: (productId: string) => Promise<void>;
  onToggleSavedArtisan: (artisanId: string) => Promise<void>;
  onInquiryCreated: (inq: BuyerInquiry) => void;
  onInquiryUpdated: (inq: BuyerInquiry, createdOrder?: MarketplaceOrder) => void;
  onMessageSent: (msg: ChatMessage) => void;
  onMessagesRead?: (artisanId: string) => void;
  realtimeConnected?: boolean;
}

const ORDER_STEPS: MarketplaceOrder["status"][] = [
  "confirmed",
  "in_production",
  "shipped",
  "completed",
];

type SortOption = "featured" | "price_asc" | "price_desc" | "newest" | "moq_asc";

export function BuyerApp(props: BuyerAppProps) {
  const {
    route,
    selectedProductId,
    selectedCategorySlug,
    onNavigate,
    selectedRole,
    onLogout,
    theme,
    onToggleTheme,
    buyerProfile,
    onBuyerProfileUpdated,
    artisans,
    products,
    inquiries,
    orders,
    messages,
    ownArtisanId,
    savedProductIds,
    savedArtisanIds,
    language,
    onSelectLanguage,
    onToggleSavedProduct,
    onToggleSavedArtisan,
    onInquiryCreated,
    onInquiryUpdated,
    onMessageSent,
    onMessagesRead,
    realtimeConnected = false,
  } = props;

  const auth = useAuth();
  const t = TRANSLATIONS[language];
  const isSellerOrAdminBrowsing = selectedRole === "seller" || selectedRole === "admin";
  const catalogBase: "/buyer" | "/marketplace" = isSellerOrAdminBrowsing ? "/marketplace" : "/buyer";

  // Show ONLY actual published products fetched from the database (no dummy supplements)
  const allCatalogProducts = useMemo<CatalogProduct[]>(() => {
    return products
      .filter((p) => p.published)
      .map((p) => ({
        ...p,
        categorySlug: resolveCategorySlug(p),
        subcategory: "",
        isFeatured: true,
      }));
  }, [products]);

  // Drawer & UI state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [filterSidebarOpen, setFilterSidebarOpen] = useState(false);
  const [lastProductOrigin, setLastProductOrigin] = useState<string>(`${catalogBase}/explore`);

  function openProduct(productId: string) {
    setLastProductOrigin(window.location.pathname || `${catalogBase}/explore`);
    onNavigate(`${catalogBase}/products/${productId}`);
  }

  const productBackLabel = lastProductOrigin.includes("/category/")
    ? "Back to Category"
    : lastProductOrigin.includes("/saved")
      ? "Back to Saved"
      : lastProductOrigin.includes("/dashboard")
        ? "Back to Home"
        : "Back to Marketplace";

  // Search & filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [aiSearching, setAiSearching] = useState(false);
  const [aiResult, setAiResult] = useState<BuyerSearchResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [activeSubcategory, setActiveSubcategory] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [stateFilter, setStateFilter] = useState<string>("all");
  const [artisanFilter, setArtisanFilter] = useState<string>("all");
  const [maxPrice, setMaxPrice] = useState<number>(25000);
  const [maxMoq, setMaxMoq] = useState<number>(100);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("featured");

  // Local saved IDs for supplementary demo items (backend only tracks seeded IDs)
  const [localSavedDemoIds, setLocalSavedDemoIds] = useState<string[]>([]);

  // Supplier directory filters
  const [artisanStateFilter, setArtisanStateFilter] = useState("all");
  const [artisanCraftFilter, setArtisanCraftFilter] = useState<CraftCategory | "all">("all");

  // Quote modal state
  const [quoteProduct, setQuoteProduct] = useState<CatalogProduct | null>(null);
  const [quoteQty, setQuoteQty] = useState(25);
  const [quotePrice, setQuotePrice] = useState(1200);
  const [quoteLocation, setQuoteLocation] = useState(buyerProfile.location || "Mumbai, Maharashtra");
  const [quoteDate, setQuoteDate] = useState("2027-01-25");
  const [quoteMsg, setQuoteMsg] = useState("");
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);

  // Quotations filter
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
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Profile / Org Profile tab & fields
  const [profileTab, setProfileTab] = useState<"user" | "org">("org");
  const [profileDraft, setProfileDraft] = useState<BuyerProfile>(buyerProfile);
  const [userEmail, setUserEmail] = useState("ananya@bazaarcollective.in");
  const [userPhone, setUserPhone] = useState("+91 98201 44510");
  const [gstin, setGstin] = useState("27AABCB1234F1Z5");
  const [savingProfile, setSavingProfile] = useState(false);

  // Settings toggles
  const [notifQuotes, setNotifQuotes] = useState(true);
  const [notifOrders, setNotifOrders] = useState(true);
  const [notifDrops, setNotifDrops] = useState(false);

  // Feedback toast/banner
  const [banner, setBanner] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setProfileDraft(buyerProfile);
  }, [buyerProfile]);

  // Reset subcategory when route category changes
  useEffect(() => {
    if (route !== "category") {
      setActiveSubcategory("all");
    }
  }, [route, selectedCategorySlug]);

  function showNotice(kind: "ok" | "err", text: string) {
    setBanner({ kind, text });
    window.setTimeout(() => setBanner(null), 4200);
  }

  function isProductSaved(product: CatalogProduct): boolean {
    return product.isDemoSupplement
      ? localSavedDemoIds.includes(product.id)
      : savedProductIds.includes(product.id);
  }

  async function handleToggleSave(product: CatalogProduct) {
    if (product.isOwnProduct) {
      showNotice("err", "You can't save your own product.");
      return;
    }
    if (isSellerOrAdminBrowsing) {
      showNotice("err", "Log in as Buyer to bookmark products to your shortlist.");
      return;
    }
    if (product.isDemoSupplement) {
      setLocalSavedDemoIds((prev) => {
        const exists = prev.includes(product.id);
        showNotice("ok", exists ? "Removed from Saved Products." : "Saved to your shortlist.");
        return exists ? prev.filter((id) => id !== product.id) : [...prev, product.id];
      });
      return;
    }
    try {
      const already = savedProductIds.includes(product.id);
      await onToggleSavedProduct(product.id);
      showNotice("ok", already ? "Removed from Saved Products." : "Saved to your shortlist.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not update saved products right now.";
      showNotice("err", msg);
    }
  }

  function handleSelectCategory(slug: string, subcategory?: string) {
    setAiResult(null);
    setAiError(null);
    setActiveSubcategory(subcategory || "all");
    setCategoryFilter(slug);
    onNavigate(`${catalogBase}/category/${slug}`);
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
    } catch (err) {
      // Fall back gracefully to local filtering
      setAiResult(null);
      setAiError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setAiSearching(false);
    }
  }

  function openQuoteModal(p: CatalogProduct) {
    if (p.isOwnProduct) {
      showNotice("err", "You can't request a quotation on your own product.");
      return;
    }
    const orgName =
      buyerProfile.businessName && buyerProfile.businessName !== "Guest Buyer"
        ? buyerProfile.businessName
        : auth.user?.fullName || auth.user?.email || "KalaSetu Buyer";
    setQuoteProduct(p);
    setQuoteError(null);
    setQuoteQty(Math.max(p.moq, 1));
    setQuotePrice(Math.round(p.price * 0.94));
    setQuoteLocation(buyerProfile.location || "Mumbai, Maharashtra");
    setQuoteMsg(
      `We are interested in sourcing ${Math.max(p.moq, 1)} units of ${p.titleEn} for ${orgName}. Please confirm lead time and bulk packaging.`
    );
  }

  async function submitQuote(e: React.FormEvent) {
    e.preventDefault();
    if (!quoteProduct) return;

    if (quoteQty < quoteProduct.moq) {
      setQuoteError(`Minimum order quantity for this item is ${quoteProduct.moq} units.`);
      return;
    }

    setQuoteError(null);
    setQuoteSubmitting(true);
    try {
      if (quoteProduct.isDemoSupplement) {
        const now = new Date().toISOString();
        const localInquiry: BuyerInquiry = {
          id: `inq-demo-${Date.now()}`,
          productId: quoteProduct.id,
          productTitle: quoteProduct.titleEn,
          productImage: quoteProduct.imageUrl,
          artisanId: quoteProduct.artisanId,
          artisanName: quoteProduct.artisanName,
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
          status: "new",
          history: [
            {
              at: now,
              actor: "buyer",
              action: "submitted quotation request",
              pricePerUnit: quotePrice,
              note: `Qty ${quoteQty} units (demo catalog item)`,
            },
          ],
          createdAt: now,
          updatedAt: now,
        };
        onInquiryCreated(localInquiry);
        setQuoteProduct(null);
        showNotice("ok", `Quotation request recorded for ${quoteProduct.artisanName}.`);
        onNavigate(`${catalogBase}/quotations`);
        return;
      }

      const { inquiry } = await api.createInquiry({
        productId: quoteProduct.id,
        buyerName:
          buyerProfile.contactPerson && buyerProfile.contactPerson !== "Guest"
            ? buyerProfile.contactPerson
            : auth.user?.fullName || auth.user?.email || "Buyer",
        organization:
          buyerProfile.businessName && buyerProfile.businessName !== "Guest Buyer"
            ? buyerProfile.businessName
            : auth.user?.fullName || auth.user?.email || "KalaSetu Buyer",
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
      onNavigate(`${catalogBase}/quotations`);
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : "Could not send enquiry.");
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
    if (ownArtisanId && activeThreadArtisanId === ownArtisanId) {
      showNotice("err", "You cannot message your own artisan studio.");
      return;
    }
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
      const { buyerProfile: updated } = await api.updateBuyerProfile({
        businessName: profileDraft.businessName,
        contactPerson: profileDraft.contactPerson,
        businessCategory: profileDraft.businessCategory,
        businessType: profileDraft.businessType,
        location: profileDraft.location,
        preferredCategories: profileDraft.preferredCategories,
        expectedMonthlyQty: profileDraft.expectedMonthlyQty,
      });
      onBuyerProfileUpdated(updated);
      showNotice("ok", "Organization profile saved.");
    } catch (err) {
      const typed = err as Error & { fieldErrors?: Record<string, string> };
      const fieldMsg = typed.fieldErrors
        ? Object.entries(typed.fieldErrors)
            .map(([k, v]) => `${k}: ${v}`)
            .join(" · ")
        : null;
      showNotice("err", fieldMsg || typed.message || "Could not save profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  function sortProducts(list: CatalogProduct[]): CatalogProduct[] {
    if (sortBy === "price_asc") return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === "price_desc") return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === "moq_asc") return [...list].sort((a, b) => a.moq - b.moq);
    if (sortBy === "newest") {
      return [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return list;
  }

  // Counts per category slug for CategorySection & CategoriesGridPage
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of BUYER_CATEGORY_LIST) {
      counts[cat.slug] = allCatalogProducts.filter((p) =>
        productMatchesCategory(p, cat.slug)
      ).length;
    }
    return counts;
  }, [allCatalogProducts]);

  // Available product states and artisan names for filters
  const productStates = useMemo(
    () => Array.from(new Set(allCatalogProducts.map((p) => p.state))).sort(),
    [allCatalogProducts]
  );
  const productArtisans = useMemo(
    () => Array.from(new Set(allCatalogProducts.map((p) => p.artisanName))).sort(),
    [allCatalogProducts]
  );

  // Featured products on homepage
  const featuredProducts = useMemo(
    () => sortProducts(allCatalogProducts).slice(0, 8),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allCatalogProducts, sortBy]
  );

  // Filtered products for Explore and Category pages
  const activeCatSlug = route === "category" ? selectedCategorySlug || "all" : categoryFilter;
  const activeCategoryDef =
    route === "category" && selectedCategorySlug
      ? getCategoryBySlug(selectedCategorySlug)
      : undefined;

  const filteredProducts = useMemo(() => {
    const list = allCatalogProducts.filter((p) => {
      if (route === "explore" && aiResult && aiResult.matchedProductIds.length > 0 && !p.isDemoSupplement) {
        if (!aiResult.matchedProductIds.includes(p.id)) return false;
      } else if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${p.titleEn} ${p.titleHi} ${p.category} ${p.categorySlug} ${p.state} ${p.cluster} ${p.tags.join(" ")} ${p.materials.join(" ")} ${p.artisanName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (activeCatSlug !== "all" && !productMatchesCategory(p, activeCatSlug)) return false;
      if (route === "category" && activeSubcategory !== "all" && !productMatchesSubcategory(p, activeSubcategory)) {
        return false;
      }
      if (stateFilter !== "all" && p.state !== stateFilter) return false;
      if (artisanFilter !== "all" && p.artisanName !== artisanFilter) return false;
      if (p.price > maxPrice) return false;
      if (p.moq > maxMoq) return false;
      if (onlyInStock && !p.inStock) return false;
      return true;
    });
    return sortProducts(list);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    allCatalogProducts,
    route,
    aiResult,
    searchQuery,
    activeCatSlug,
    activeSubcategory,
    stateFilter,
    artisanFilter,
    maxPrice,
    maxMoq,
    onlyInStock,
    sortBy,
  ]);

  const activeProduct = selectedProductId
    ? allCatalogProducts.find((p) => p.id === selectedProductId) || null
    : null;
  const activeProductArtisan = activeProduct
    ? artisans.find((a) => a.id === activeProduct.artisanId) || null
    : null;

  // Record a product view via GET /api/products/{id} once per detail open so the seller's
  // Business Analytics view counter increments in DB and pushes live via SSE.
  const lastTrackedViewIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (route !== "product-detail" || !selectedProductId) {
      lastTrackedViewIdRef.current = null;
      return;
    }
    if (lastTrackedViewIdRef.current === selectedProductId) return;
    lastTrackedViewIdRef.current = selectedProductId;
    api.getProduct(selectedProductId).catch(() => {});
  }, [route, selectedProductId]);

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

  const sortedThreadArtisans = useMemo(() => {
    const eligible = ownArtisanId ? artisans.filter((a) => a.id !== ownArtisanId) : artisans;
    return [...eligible].sort((a, b) => {
      const aMsgs = messages.filter((m) => m.artisanId === a.id && (!ownArtisanId || m.artisanId !== ownArtisanId));
      const bMsgs = messages.filter((m) => m.artisanId === b.id && (!ownArtisanId || m.artisanId !== ownArtisanId));
      const aLast = aMsgs.length ? new Date(aMsgs[aMsgs.length - 1].createdAt).getTime() : 0;
      const bLast = bMsgs.length ? new Date(bMsgs[bMsgs.length - 1].createdAt).getTime() : 0;
      if (bLast !== aLast) return bLast - aLast;
      return a.name.localeCompare(b.name);
    });
  }, [artisans, messages, ownArtisanId]);

  const unreadMessagesCount = useMemo(
    () =>
      messages.filter(
        (m) => m.senderRole === "seller" && m.read === false && (!ownArtisanId || m.artisanId !== ownArtisanId)
      ).length,
    [messages, ownArtisanId]
  );

  const threadMessages = useMemo(
    () =>
      activeThreadArtisanId && (!ownArtisanId || activeThreadArtisanId !== ownArtisanId)
        ? messages.filter((m) => m.artisanId === activeThreadArtisanId)
        : [],
    [messages, activeThreadArtisanId, ownArtisanId]
  );

  useEffect(() => {
    if (route !== "messages") return;
    if ((!activeThreadArtisanId || (ownArtisanId && activeThreadArtisanId === ownArtisanId)) && sortedThreadArtisans[0]?.id) {
      setActiveThreadArtisanId(sortedThreadArtisans[0].id);
      return;
    }
    const hasUnread = threadMessages.some((m) => m.senderRole === "seller" && m.read === false);
    if (activeThreadArtisanId && hasUnread && auth.isAuthenticated) {
      onMessagesRead?.(activeThreadArtisanId);
      api.markThreadRead(activeThreadArtisanId).catch(() => {});
    }
  }, [route, activeThreadArtisanId, sortedThreadArtisans, threadMessages, auth.isAuthenticated, onMessagesRead]);

  useEffect(() => {
    if (route === "messages") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [route, threadMessages.length, activeThreadArtisanId]);

  const pendingCounterCount = inquiries.filter((i) => i.status === "countered").length;
  const openQuotesCount = inquiries.filter(
    (i) => i.status === "new" || i.status === "countered"
  ).length;
  const activeOrdersCount = orders.filter((o) => o.status !== "completed").length;
  const savedProducts = allCatalogProducts.filter((p) => isProductSaved(p));
  const savedArtisans = artisans.filter((a) => savedArtisanIds.includes(a.id));

  const filteredInquiries = inquiries.filter(
    (i) => quoteTab === "all" || i.status === quoteTab
  );

  const activeFilterCount =
    (stateFilter !== "all" ? 1 : 0) +
    (artisanFilter !== "all" ? 1 : 0) +
    (maxPrice < 25000 ? 1 : 0) +
    (maxMoq < 100 ? 1 : 0) +
    (onlyInStock ? 1 : 0);

  const resetAllFilters = () => {
    setSearchQuery("");
    setAiResult(null);
    setAiError(null);
    setCategoryFilter("all");
    setActiveSubcategory("all");
    setStateFilter("all");
    setArtisanFilter("all");
    setMaxPrice(25000);
    setMaxMoq(100);
    setOnlyInStock(false);
  };

  return (
    <div className="pallet-bg min-h-screen text-pb-ink flex flex-col">
      {/* 1. PRESERVED TOPMOST NAVBAR */}
      <header className="sticky top-0 z-30 w-full pallet-glass border-x-0 border-t-0 border-b border-pb-border text-pb-ink">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-[61px] flex items-center gap-3 sm:gap-5">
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
              if (route !== "explore" && route !== "category") onNavigate(`${catalogBase}/explore`);
              handleAISearch();
            }}
            className="hidden md:flex flex-1 items-stretch overflow-hidden rounded-full border border-pb-border bg-pb-paper shadow-card focus-within:ring-2 focus-within:ring-pb-zest"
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

          {/* Right Controls: 3 Languages + Profile Dropdown (authenticated) OR Login / Signup */}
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

            {auth.isLoading ? (
              <div
                aria-label="Loading account"
                className="h-10 w-28 animate-pulse rounded-full bg-pb-mist border border-pb-border"
              />
            ) : isSellerOrAdminBrowsing ? (
              <UserProfileMenu
                user={auth.user}
                role={selectedRole}
                onNavigate={onNavigate}
                onLogout={onLogout}
              />
            ) : auth.isAuthenticated || selectedRole === "buyer" ? (
              <ProfileDropdown
                buyerProfile={buyerProfile}
                ordersCount={activeOrdersCount}
                quotationsCount={openQuotesCount}
                messagesCount={unreadMessagesCount}
                savedCount={savedProducts.length}
                onNavigate={onNavigate}
                onLogout={onLogout}
              />
            ) : (
              <>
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
                <button
                  type="button"
                  onClick={() => onNavigate("/login?role=buyer")}
                  className="sm:hidden inline-flex h-9 items-center gap-1.5 rounded-full bg-pb-ink px-3.5 text-xs font-semibold text-pb-paper cursor-pointer"
                >
                  <User className="size-3.5" />
                  <span>Log in</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile Search Row */}
        <div className="md:hidden px-4 pb-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (route !== "explore" && route !== "category") onNavigate(`${catalogBase}/explore`);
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
      </header>

      {/* 2. SECONDARY CATEGORY NAVIGATION BAR (hidden on categories, category detail, and product detail pages) */}
      {route !== "categories" && route !== "category" && route !== "product-detail" && (
        <SecondaryNavbar
          activeCategorySlug={null}
          isHomeActive={route === "dashboard"}
          isArtisansActive={route === "artisans"}
          onOpenDrawer={() => setDrawerOpen(true)}
          onGoHome={() => {
            resetAllFilters();
            onNavigate(`${catalogBase}/dashboard`);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onSelectCategory={(slug) => handleSelectCategory(slug)}
          onOpenArtisans={() => onNavigate(`${catalogBase}/artisans`)}
        />
      )}

      {/* LEFT FILTER SIDEBAR (Blurred overlay) */}
      <FilterSidebar
        open={filterSidebarOpen}
        onClose={() => setFilterSidebarOpen(false)}
        values={{ stateFilter, artisanFilter, maxPrice, maxMoq, onlyInStock }}
        availableStates={productStates}
        availableArtisans={productArtisans}
        onApply={(next) => {
          setStateFilter(next.stateFilter);
          setArtisanFilter(next.artisanFilter);
          setMaxPrice(next.maxPrice);
          setMaxMoq(next.maxMoq);
          setOnlyInStock(next.onlyInStock);
        }}
        onReset={() => {
          setStateFilter("all");
          setArtisanFilter("all");
          setMaxPrice(25000);
          setMaxMoq(100);
          setOnlyInStock(false);
        }}
      />

      {/* 3. LEFT EXPANDABLE SIDEBAR DRAWER */}
      <CategoryDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeRoute={route}
        activeCategorySlug={route === "category" ? selectedCategorySlug || null : null}
        quotationsCount={openQuotesCount}
        ordersCount={activeOrdersCount}
        savedCount={savedProducts.length}
        basePath={catalogBase}
        hideBuyerServices={isSellerOrAdminBrowsing}
        onNavigate={onNavigate}
        onSelectCategory={(slug, sub) => handleSelectCategory(slug, sub)}
      />

      {/* Toast Notification Banner */}
      {banner && (
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 pt-4">
          <div
            role="status"
            className={`px-4 py-3 rounded-2xl text-sm font-medium flex items-center justify-between gap-3 border shadow-card ${
              banner.kind === "ok"
                ? "bg-pb-zest/25 border-pb-zest/60 text-pb-ink"
                : "bg-pb-tangerine/15 border-pb-tangerine/40 text-pb-ink"
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="p-1 rounded-full hover:bg-pb-paper/60 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* FULL-WIDTH PROMOTIONAL BANNER (Homepage only, directly below secondary navbar) */}
      {route === "dashboard" && <PromotionalCarousel onNavigate={onNavigate} />}

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-7">
        {/* ==================== 1. HOMEPAGE ==================== */}
        {route === "dashboard" && (
          <div className="space-y-10 sm:space-y-12">
            {/* Shop by Category Horizontal Row */}
            <CategorySection
              countsBySlug={categoryCounts}
              onSelectCategory={(slug) => handleSelectCategory(slug)}
              onViewAll={() => onNavigate(`${catalogBase}/categories`)}
            />

            {/* Featured Products Grid */}
            <section aria-labelledby="featured-products-heading" className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2
                    id="featured-products-heading"
                    className="text-2xl sm:text-[1.75rem] font-bold tracking-tight text-pb-ink"
                  >
                    Featured Products
                  </h2>
                  <p className="text-sm text-pb-ink-muted mt-1">
                    Discover unique handcrafted products from Indian artisans.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    aria-label="Sort featured products"
                    className="h-9 px-3.5 rounded-full bg-pb-paper border border-pb-border text-xs font-semibold text-pb-ink cursor-pointer"
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="newest">Recently Added</option>
                    <option value="moq_asc">Minimum Order Quantity</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => onNavigate(`${catalogBase}/explore`)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-pb-ink px-4 py-2 text-xs font-semibold text-pb-paper hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                  >
                    <span>View All Products</span>
                    <ArrowRight className="size-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 gap-5">
                {featuredProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    saved={isProductSaved(p)}
                    ownProduct={Boolean(p.isOwnProduct)}
                    hideSave={isSellerOrAdminBrowsing}
                    onToggleSave={() => handleToggleSave(p)}
                    onOpen={() => openProduct(p.id)}
                    onQuote={() => openQuoteModal(p)}
                  />
                ))}
              </div>
            </section>

            {/* Counter-offers notice (compact, only when active) */}
            {pendingCounterCount > 0 && (
              <section className="pallet-glass rounded-[24px] border border-pb-border p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-pb-tangerine">
                    Action Needed · B2B Quotations
                  </p>
                  <h3 className="text-base font-bold text-pb-ink mt-1">
                    You have {pendingCounterCount} counter-offer{pendingCounterCount > 1 ? "s" : ""} awaiting review
                  </h3>
                </div>
                <PillButton
                  variant="zest"
                  size="sm"
                  onClick={() => onNavigate(`${catalogBase}/quotations`)}
                >
                  Review Quotations
                </PillButton>
              </section>
            )}
          </div>
        )}

        {/* ==================== 2. ALL CATEGORIES GRID ==================== */}
        {route === "categories" && (
          <CategoriesGridPage
            countsBySlug={categoryCounts}
            onBack={() => onNavigate(`${catalogBase}/${isSellerOrAdminBrowsing ? "explore" : "dashboard"}`)}
            onSelectCategory={(slug) => handleSelectCategory(slug)}
            onSelectSubcategory={(slug, sub) => handleSelectCategory(slug, sub)}
          />
        )}

        {/* ==================== 3. CATEGORY & EXPLORE MARKETPLACE ==================== */}
        {(route === "explore" || route === "category") && (
          <div className="space-y-6">
            {/* Heading & Back Link */}
            <div className="flex flex-col gap-3">
              {route === "category" && (
                <button
                  type="button"
                  onClick={() => onNavigate(`${catalogBase}/categories`)}
                  className="inline-flex w-fit items-center gap-1.5 rounded-full border border-pb-border bg-pb-paper px-3.5 py-1.5 text-xs font-semibold text-pb-ink hover:bg-pb-mist cursor-pointer"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>Back to Categories</span>
                </button>
              )}

              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-pb-ink-muted">
                    {route === "category" ? "Category Marketplace" : "All Crafts"}
                  </p>
                  <h1 className="display-pb text-3xl sm:text-4xl text-pb-ink mt-1">
                    {activeCategoryDef ? activeCategoryDef.label : "Explore Marketplace"}
                  </h1>
                  {activeCategoryDef && (
                    <p className="text-sm text-pb-ink-muted mt-1.5 max-w-2xl">
                      {activeCategoryDef.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-medium text-pb-ink-muted">
                    {filteredProducts.length} {filteredProducts.length === 1 ? "product" : "products"}
                  </span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    aria-label="Sort products"
                    className="h-9 px-3.5 rounded-full bg-pb-paper border border-pb-border text-xs font-semibold text-pb-ink cursor-pointer"
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="newest">Recently Added</option>
                    <option value="moq_asc">Minimum Order Quantity</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Filter Button + Subcategory / Category Chips Row */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setFilterSidebarOpen(true)}
                className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full bg-[#0c1a3d] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#1b2f63] cursor-pointer"
              >
                <SlidersHorizontal className="size-3.5 text-pb-zest" />
                <span>Filter</span>
                {activeFilterCount > 0 && (
                  <span className="grid size-5 place-items-center rounded-full bg-pb-zest text-[10px] font-bold text-[#0c1a3d]">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <span aria-hidden="true" className="h-5 w-px bg-pb-border shrink-0 mx-0.5" />

              {activeCategoryDef ? (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveSubcategory("all")}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      activeSubcategory === "all"
                        ? "bg-pb-ink text-pb-paper"
                        : "bg-pb-paper border border-pb-border text-pb-ink-muted hover:text-pb-ink"
                    }`}
                  >
                    All {activeCategoryDef.shortLabel}
                  </button>
                  {activeCategoryDef.subcategories.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setActiveSubcategory(sub)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        activeSubcategory === sub
                          ? "bg-pb-zest text-[#0c1a3d]"
                          : "bg-pb-paper border border-pb-border text-pb-ink-muted hover:text-pb-ink"
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setCategoryFilter("all")}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      categoryFilter === "all"
                        ? "bg-pb-ink text-pb-paper"
                        : "bg-pb-paper border border-pb-border text-pb-ink-muted hover:text-pb-ink"
                    }`}
                  >
                    All Crafts
                  </button>
                  {BUYER_CATEGORY_LIST.map((c) => (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => setCategoryFilter(c.slug)}
                      className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        categoryFilter === c.slug
                          ? "bg-pb-ink text-pb-paper"
                          : "bg-pb-paper border border-pb-border text-pb-ink-muted hover:text-pb-ink"
                      }`}
                    >
                      {c.shortLabel}
                    </button>
                  ))}
                </>
              )}

              {(aiResult ||
                searchQuery ||
                activeFilterCount > 0 ||
                activeSubcategory !== "all") && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="ml-auto shrink-0 pl-2 text-xs font-bold text-pb-ink underline decoration-pb-zest decoration-2 underline-offset-4 cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>

            {aiError && (
              <div className="p-3 rounded-2xl bg-pb-tangerine/15 border border-pb-tangerine/40 text-xs text-pb-ink">
                {aiError}
              </div>
            )}

            {aiResult && (
              <div className="p-3.5 rounded-2xl bg-pb-zest/20 border border-pb-zest/50 text-xs text-pb-ink flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="font-bold">Search Match:</strong>{" "}
                  {aiResult.interpretedIntent}
                </span>
                <span className="font-mono text-pb-ink-muted">
                  {aiResult.matchedProductIds.length} matched
                </span>
              </div>
            )}

            {filteredProducts.length === 0 ? (
              <EmptyState
                title="No matching handcrafted products found"
                description="Try clearing a subcategory or widening your price and MOQ filters to see more artisan lots."
                action={
                  <PillButton variant="zest" size="sm" onClick={resetAllFilters}>
                    Reset Filters
                  </PillButton>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {filteredProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    saved={isProductSaved(p)}
                    ownProduct={Boolean(p.isOwnProduct)}
                    hideSave={isSellerOrAdminBrowsing}
                    onToggleSave={() => handleToggleSave(p)}
                    onOpen={() => openProduct(p.id)}
                    onQuote={() => openQuoteModal(p)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== 4. PRODUCT DETAIL PAGE ==================== */}
        {route === "product-detail" && (
          <div className="space-y-6">
            <button
              type="button"
              onClick={() => onNavigate(lastProductOrigin)}
              className="inline-flex items-center gap-1.5 rounded-full border border-pb-border bg-pb-paper px-4 py-2 text-xs font-semibold text-pb-ink hover:bg-pb-mist cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              {productBackLabel}
            </button>

            {!activeProduct ? (
              <EmptyState
                title="Product not found"
                description="This listing may have been removed or unpublished."
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-6 space-y-4">
                  <div className="overflow-hidden rounded-[24px] border border-pb-border bg-pb-paper shadow-card">
                    <ImageWithFallback
                      src={activeProduct.imageUrl}
                      alt={activeProduct.titleEn}
                      className="w-full aspect-[4/3] object-cover"
                    />
                  </div>
                  <div className="pallet-glass rounded-[24px] border border-pb-border p-5 shadow-card space-y-3">
                    <h3 className="text-sm font-bold text-pb-ink">Specifications & Compliance</h3>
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
                  <div className="pallet-glass rounded-[24px] border border-pb-border p-6 sm:p-7 shadow-float space-y-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-pb-ink-muted">
                          {t.categories[activeProduct.category]} · SKU {activeProduct.sku}
                        </p>
                        <h1 className="display-pb text-2xl sm:text-3xl text-pb-ink leading-tight">
                          {activeProduct.titleEn}
                        </h1>
                        <p className="text-sm text-pb-ink-muted">{activeProduct.titleHi}</p>
                      </div>
                      {!activeProduct.isOwnProduct && !isSellerOrAdminBrowsing && (
                        <button
                          type="button"
                          onClick={() => handleToggleSave(activeProduct)}
                          className={`p-2.5 rounded-full border cursor-pointer shrink-0 transition-colors ${
                            isProductSaved(activeProduct)
                              ? "bg-pb-zest border-pb-zest text-[#0c1a3d]"
                              : "bg-pb-paper border-pb-border text-pb-ink-muted hover:text-pb-ink"
                          }`}
                          aria-label="Save product"
                        >
                          <Heart className={`w-5 h-5 ${isProductSaved(activeProduct) ? "fill-current" : ""}`} />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-4 p-4 rounded-2xl bg-pb-mist border border-pb-border">
                      <div>
                        <p className="text-xs text-pb-ink-muted">Wholesale unit price</p>
                        <p className="text-3xl font-bold font-mono tabular-nums text-pb-ink">
                          ₹{activeProduct.price.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div className="text-right text-xs text-pb-ink-muted space-y-0.5 tabular-nums">
                        <p>
                          MOQ: <strong className="text-pb-ink">{activeProduct.moq} pieces</strong>
                        </p>
                        <p>
                          Ready stock: <strong className="text-success">{activeProduct.stock} units</strong>
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-pb-ink leading-relaxed">{activeProduct.descriptionEn}</p>

                    {activeProduct.bulletsEn.length > 0 && (
                      <ul className="space-y-2 text-sm text-pb-ink-muted">
                        {activeProduct.bulletsEn.map((b, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <Check className="w-4 h-4 text-success shrink-0 mt-0.5" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Bulk pricing tiers */}
                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      {[
                        { qty: `${activeProduct.moq}+`, disc: 0 },
                        { qty: "25+", disc: 6 },
                        { qty: "100+", disc: 12 },
                      ].map((tier) => (
                        <div key={tier.qty} className="p-3 rounded-2xl bg-pb-mist border border-pb-border">
                          <p className="text-pb-ink-muted font-medium">{tier.qty} units</p>
                          <p className="font-mono font-bold text-pb-ink mt-0.5 tabular-nums">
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

                    {activeProduct.isOwnProduct ? (
                      <div className="rounded-2xl border border-pb-border bg-pb-mist px-4 py-3 text-sm font-semibold text-pb-ink">
                        This is your own product
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row gap-3 pt-1">
                        <PillButton
                          variant="zest"
                          className="flex-1 justify-between"
                          onClick={() => openQuoteModal(activeProduct)}
                        >
                          Request Bulk Quotation
                        </PillButton>
                        <PillButton
                          variant="glass"
                          onClick={() => {
                            setActiveThreadArtisanId(activeProduct.artisanId);
                            onNavigate(`${catalogBase}/messages`);
                          }}
                        >
                          Message Artisan
                        </PillButton>
                      </div>
                    )}
                  </div>

                  {/* Artisan Card */}
                  {activeProductArtisan && (
                    <div className="pallet-glass rounded-[24px] border border-pb-border p-5 shadow-card flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <ImageWithFallback
                          src={activeProductArtisan.avatarUrl}
                          alt={activeProductArtisan.name}
                          className="w-12 h-12 rounded-2xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-pb-ink truncate">
                              {activeProductArtisan.name}
                            </p>
                            {activeProductArtisan.verifiedStatus === "verified" && (
                              <ShieldCheck className="w-4 h-4 text-success shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-pb-ink-muted truncate">
                            {activeProductArtisan.cluster}, {activeProductArtisan.state} ·{" "}
                            {activeProductArtisan.productionCapacity}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSavedArtisan(activeProductArtisan.id)}
                        className="h-9 px-4 rounded-full border border-pb-border bg-pb-paper hover:bg-pb-mist text-xs font-semibold text-pb-ink cursor-pointer shrink-0"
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

        {/* ==================== 5. ARTISAN DIRECTORY ==================== */}
        {route === "artisans" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="display-pb text-3xl sm:text-4xl text-pb-ink">
                  Artisan Supplier Directory
                </h1>
                <p className="text-sm text-pb-ink-muted mt-1">
                  Connect directly with verified craft clusters across India.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={artisanStateFilter}
                  onChange={(e) => setArtisanStateFilter(e.target.value)}
                  className="h-10 px-4 rounded-full bg-pb-paper border border-pb-border text-xs font-semibold text-pb-ink cursor-pointer"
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
                  className="h-10 px-4 rounded-full bg-pb-paper border border-pb-border text-xs font-semibold text-pb-ink cursor-pointer"
                >
                  <option value="all">All Crafts</option>
                  <option value="textile">Textiles</option>
                  <option value="pottery">Pottery</option>
                  <option value="wood">Woodcraft</option>
                  <option value="jewelry">Jewelry</option>
                  <option value="metalwork">Metalwork</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredArtisans.map((art) => {
                const count = allCatalogProducts.filter((p) => p.artisanId === art.id).length;
                const saved = savedArtisanIds.includes(art.id);
                return (
                  <div
                    key={art.id}
                    className="pallet-glass rounded-[22px] border border-pb-border p-5 shadow-card flex flex-col gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ImageWithFallback
                          src={art.avatarUrl}
                          alt={art.name}
                          className="w-14 h-14 rounded-2xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-base font-bold text-pb-ink truncate">{art.name}</p>
                          <p className="text-xs text-pb-ink-muted flex items-center gap-1 truncate">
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
                        className={`p-2 rounded-full border cursor-pointer ${
                          saved
                            ? "bg-pb-zest border-pb-zest text-[#0c1a3d]"
                            : "bg-pb-paper border-pb-border text-pb-ink-muted"
                        }`}
                        aria-label="Save artisan"
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-pb-ink-muted leading-relaxed line-clamp-3">
                      {art.bio}
                    </p>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-pb-mist p-3 rounded-2xl border border-pb-border">
                      <div>
                        <p className="text-pb-ink-muted">Capacity</p>
                        <p className="font-semibold text-pb-ink truncate">{art.productionCapacity}</p>
                      </div>
                      <div>
                        <p className="text-pb-ink-muted">Listings</p>
                        <p className="font-semibold text-pb-ink">{count} active lots</p>
                      </div>
                    </div>

                    <div className="flex gap-2 mt-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setArtisanFilter(art.name);
                          setCategoryFilter("all");
                          setAiResult(null);
                          onNavigate(`${catalogBase}/explore`);
                        }}
                        className="flex-1 h-10 rounded-full bg-pb-ink text-pb-paper text-xs font-semibold cursor-pointer hover:opacity-90 transition-opacity"
                      >
                        View Catalog
                      </button>
                      {ownArtisanId && art.id === ownArtisanId ? (
                        <span className="h-10 px-4 rounded-full border border-pb-border bg-pb-mist text-xs font-semibold text-pb-ink-muted inline-flex items-center">
                          Your Studio
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveThreadArtisanId(art.id);
                            onNavigate(`${catalogBase}/messages`);
                          }}
                          className="h-10 px-4 rounded-full border border-pb-border bg-pb-paper hover:bg-pb-mist text-xs font-semibold text-pb-ink cursor-pointer"
                        >
                          Chat
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== 6. QUOTATIONS ==================== */}
        {route === "quotations" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="display-pb text-3xl sm:text-4xl text-pb-ink">My Quotations</h1>
                <p className="text-sm text-pb-ink-muted mt-1">
                  Track bulk RFQs, negotiate pricing, and accept artisan counter-offers.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["all", "new", "countered", "accepted", "declined"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setQuoteTab(tab)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize cursor-pointer ${
                      quoteTab === tab
                        ? "bg-pb-ink text-pb-paper"
                        : "bg-pb-paper border border-pb-border text-pb-ink-muted hover:text-pb-ink"
                    }`}
                  >
                    {tab === "new" ? "Requested" : tab}
                  </button>
                ))}
              </div>
            </div>

            {filteredInquiries.length === 0 ? (
              <EmptyState
                title="No quotations in this view"
                description="Browse handmade lots and submit a bulk quotation request to begin negotiation."
                action={
                  <PillButton
                    variant="zest"
                    size="sm"
                    onClick={() => onNavigate(`${catalogBase}/explore`)}
                  >
                    Explore Products
                  </PillButton>
                }
              />
            ) : (
              <div className="space-y-4">
                {filteredInquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="pallet-glass rounded-[22px] border border-pb-border p-5 sm:p-6 shadow-card space-y-4"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        <ImageWithFallback
                          src={inq.productImage}
                          alt={inq.productTitle}
                          className="w-16 h-16 rounded-2xl object-cover shrink-0"
                        />
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-base font-bold text-pb-ink">{inq.productTitle}</p>
                            <StatusLabel status={inq.status} />
                          </div>
                          <p className="text-xs text-pb-ink-muted">
                            Supplier: <strong className="text-pb-ink">{inq.artisanName}</strong> · Qty{" "}
                            <strong className="font-mono text-pb-ink">{inq.quantity}</strong> · Offer{" "}
                            <strong className="font-mono text-pb-ink">
                              ₹{inq.offeredPricePerUnit.toLocaleString("en-IN")}
                            </strong>
                            {inq.counterPricePerUnit ? (
                              <>
                                {" "}
                                · Counter{" "}
                                <strong className="font-mono text-pb-ink">
                                  ₹{inq.counterPricePerUnit.toLocaleString("en-IN")}
                                </strong>
                              </>
                            ) : null}
                          </p>
                          <p className="text-xs text-pb-ink-muted">{inq.message}</p>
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
                            className="h-9 px-4 rounded-full bg-pb-zest text-[#0c1a3d] text-xs font-bold cursor-pointer shrink-0 disabled:opacity-60"
                          >
                            Accept Counter
                          </button>
                          <button
                            type="button"
                            disabled={busyInquiryId === inq.id}
                            onClick={() =>
                              handleBuyerRespond(inq, "declined", "Declined counter-offer.")
                            }
                            className="h-9 px-4 rounded-full border border-pb-border bg-pb-paper text-xs font-semibold text-pb-ink-muted cursor-pointer disabled:opacity-60"
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </div>

                    {inq.history && inq.history.length > 0 && (
                      <div className="pt-3 border-t border-pb-border space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-pb-ink-muted">
                          Negotiation Timeline
                        </p>
                        {inq.history.map((ev, i) => (
                          <div key={i} className="text-xs text-pb-ink-muted flex flex-wrap gap-x-2">
                            <span className="font-semibold text-pb-ink capitalize">{ev.actor}</span>
                            <span>{ev.action}</span>
                            {ev.pricePerUnit ? (
                              <span className="font-mono font-semibold text-pb-ink">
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

        {/* ==================== 7. ORDERS ==================== */}
        {route === "orders" && (
          <div className="space-y-6">
            <div>
              <h1 className="display-pb text-3xl sm:text-4xl text-pb-ink">My Orders</h1>
              <p className="text-sm text-pb-ink-muted mt-1">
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
                    <div
                      key={ord.id}
                      className="pallet-glass rounded-[22px] border border-pb-border p-5 sm:p-6 shadow-card space-y-5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4 min-w-0">
                          <ImageWithFallback
                            src={ord.productImage}
                            alt={ord.productTitle}
                            className="w-16 h-16 rounded-2xl object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-pb-ink">
                                {ord.orderNumber}
                              </span>
                              <StatusLabel status={ord.status} />
                            </div>
                            <p className="text-base font-bold text-pb-ink truncate mt-0.5">
                              {ord.productTitle}
                            </p>
                            <p className="text-xs text-pb-ink-muted">
                              {ord.artisanName} · {ord.quantity} units · {ord.deliveryLocation}
                            </p>
                          </div>
                        </div>
                        <div className="text-left sm:text-right shrink-0">
                          <p className="text-xs text-pb-ink-muted">Total Value</p>
                          <p className="text-xl font-bold font-mono tabular-nums text-pb-ink">
                            ₹{ord.totalAmount.toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-2 pt-2">
                        {ORDER_STEPS.map((st, idx) => {
                          const done = idx <= activeIdx;
                          return (
                            <div key={st} className="space-y-1.5">
                              <div
                                className={`h-2 rounded-full transition-colors ${
                                  done ? "bg-pb-zest" : "bg-pb-border"
                                }`}
                              />
                              <p
                                className={`text-[11px] font-semibold capitalize ${
                                  done ? "text-pb-ink" : "text-pb-ink-muted"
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

        {/* ==================== 8. MESSAGES ==================== */}
        {route === "messages" && (
          <div className="pallet-glass rounded-[24px] border border-pb-border shadow-card overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[560px]">
            <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-pb-border bg-pb-mist/60 p-3 space-y-1.5 overflow-y-auto max-h-[560px]">
              <div className="px-3 py-2 flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-pb-ink-muted">
                  Artisan Threads
                </p>
                {unreadMessagesCount > 0 && (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-pb-zest text-[#0c1a3d] text-[10px] font-bold flex items-center justify-center">
                    {unreadMessagesCount} new
                  </span>
                )}
              </div>
              {sortedThreadArtisans.map((art) => {
                const artMsgs = messages.filter((m) => m.artisanId === art.id);
                const last = artMsgs[artMsgs.length - 1];
                const unread = artMsgs.filter((m) => m.senderRole === "seller" && m.read === false).length;
                const active = activeThreadArtisanId === art.id;
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => setActiveThreadArtisanId(art.id)}
                    className={`w-full p-3 rounded-2xl text-left flex items-center gap-3 cursor-pointer transition-colors ${
                      active ? "bg-pb-paper border border-pb-border shadow-card" : "hover:bg-pb-paper/60"
                    }`}
                  >
                    <ImageWithFallback
                      src={art.avatarUrl}
                      alt={art.name}
                      className="w-10 h-10 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-pb-ink truncate">{art.name}</p>
                        {unread > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-pb-zest text-[#0c1a3d] text-[10px] font-bold flex items-center justify-center shrink-0">
                            {unread}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-pb-ink-muted truncate">
                        {last ? last.text : `${art.cluster} · Start chat`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </aside>

            <section className="md:col-span-8 flex flex-col">
              <div className="px-5 py-4 border-b border-pb-border flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-pb-ink">
                    {artisans.find((a) => a.id === activeThreadArtisanId)?.name || "Select Artisan"}
                  </p>
                  <p className="text-xs text-pb-ink-muted">
                    Translate any message to read it in{" "}
                    {LANGUAGES.find((l) => l.code === language)?.englishName}.
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                    realtimeConnected
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                      : "bg-pb-mist text-pb-ink-muted border-pb-border"
                  }`}
                >
                  <span
                    className={`size-1.5 rounded-full ${
                      realtimeConnected ? "bg-emerald-500 animate-pulse" : "bg-pb-ink-muted"
                    }`}
                  />
                  {realtimeConnected ? "Live" : "Syncing"}
                </span>
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[410px]">
                {threadMessages.length === 0 ? (
                  <p className="text-sm text-pb-ink-muted text-center py-12">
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
                              ? "bg-pb-ink text-pb-paper"
                              : "bg-pb-paper border border-pb-border text-pb-ink"
                          }`}
                        >
                          <p
                            className={`text-[10px] font-semibold mb-1 flex items-center justify-between gap-3 ${
                              mine ? "text-pb-paper/75" : "text-pb-ink-muted"
                            }`}
                          >
                            <span>{msg.senderName}</span>
                            <span>
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </p>
                          <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                          {translated && (
                            <p
                              className={`mt-2 pt-2 border-t text-xs ${
                                mine
                                  ? "border-pb-paper/20 text-pb-paper/90"
                                  : "border-pb-border text-pb-ink-muted"
                              }`}
                            >
                              {translated}
                            </p>
                          )}
                        </div>
                        {!mine && !translated && (
                          <button
                            type="button"
                            onClick={() => handleTranslate(msg)}
                            disabled={translatingId === msg.id}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-pb-ink underline decoration-pb-zest decoration-2 underline-offset-2 cursor-pointer px-1"
                          >
                            <Languages className="w-3 h-3" />
                            <span>
                              {translatingId === msg.id ? "Translating..." : "Translate"}
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleSendMessage}
                className="p-4 border-t border-pb-border flex items-center gap-2.5"
              >
                <input
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                  placeholder="Write a message to this artisan..."
                  className="flex-1 h-11 px-5 rounded-full bg-pb-paper border border-pb-border text-sm text-pb-ink focus:outline-none focus:ring-2 focus:ring-pb-zest"
                />
                <button
                  type="submit"
                  disabled={sendingMsg || !draftMessage.trim()}
                  className="h-11 px-5 rounded-full bg-pb-zest text-[#0c1a3d] text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </form>
            </section>
          </div>
        )}

        {/* ==================== 9. SAVED PRODUCTS ==================== */}
        {route === "saved" && (
          <div className="space-y-8">
            <h1 className="display-pb text-3xl sm:text-4xl text-pb-ink">Saved Shortlist</h1>

            <section className="space-y-4">
              <h2 className="text-base font-bold text-pb-ink">
                Saved Products ({savedProducts.length})
              </h2>
              {savedProducts.length === 0 ? (
                <EmptyState
                  title="No saved products yet"
                  description="Bookmark handcrafted listings while exploring to compare them here."
                  action={
                    <PillButton
                      variant="zest"
                      size="sm"
                      onClick={() => onNavigate(`${catalogBase}/explore`)}
                    >
                      Explore Products
                    </PillButton>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {savedProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      saved
                      ownProduct={Boolean(p.isOwnProduct)}
                      hideSave={isSellerOrAdminBrowsing}
                      onToggleSave={() => handleToggleSave(p)}
                      onOpen={() => openProduct(p.id)}
                      onQuote={() => openQuoteModal(p)}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <h2 className="text-base font-bold text-pb-ink">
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
                    <div
                      key={a.id}
                      className="pallet-glass rounded-[20px] border border-pb-border p-4 shadow-card flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ImageWithFallback
                          src={a.avatarUrl}
                          alt={a.name}
                          className="w-12 h-12 rounded-2xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-pb-ink truncate">{a.name}</p>
                          <p className="text-xs text-pb-ink-muted truncate">
                            {a.cluster}, {a.state}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSavedArtisan(a.id)}
                        className="text-xs font-semibold text-pb-ink underline decoration-pb-zest decoration-2 underline-offset-4 cursor-pointer shrink-0"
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

        {/* ==================== 10. PROFILE & ORGANIZATION ==================== */}
        {route === "profile" && (
          <div className="max-w-2xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="display-pb text-3xl text-pb-ink">Buyer Profile</h1>
                <p className="text-sm text-pb-ink-muted mt-1">
                  Manage your account and B2B organization sourcing details.
                </p>
              </div>
              <div className="inline-flex rounded-full bg-pb-paper border border-pb-border p-1">
                <button
                  type="button"
                  onClick={() => setProfileTab("user")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                    profileTab === "user" ? "bg-pb-ink text-pb-paper" : "text-pb-ink-muted"
                  }`}
                >
                  <User className="size-3.5" />
                  <span>My Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => setProfileTab("org")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                    profileTab === "org" ? "bg-pb-ink text-pb-paper" : "text-pb-ink-muted"
                  }`}
                >
                  <Building2 className="size-3.5" />
                  <span>Organization</span>
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSaveProfile}
              className="pallet-glass rounded-[24px] border border-pb-border p-6 sm:p-8 shadow-float space-y-5"
            >
              {profileTab === "user" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1.5 text-xs font-semibold text-pb-ink-muted">
                    <span>Full Name</span>
                    <input
                      value={profileDraft.contactPerson}
                      onChange={(e) =>
                        setProfileDraft((d) => ({ ...d, contactPerson: e.target.value }))
                      }
                      className="w-full h-11 px-4 rounded-full bg-pb-paper border border-pb-border text-sm text-pb-ink font-normal"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-pb-ink-muted">
                    <span>Email Address</span>
                    <input
                      type="email"
                      value={userEmail}
                      onChange={(e) => setUserEmail(e.target.value)}
                      className="w-full h-11 px-4 rounded-full bg-pb-paper border border-pb-border text-sm text-pb-ink font-normal"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-pb-ink-muted">
                    <span>Phone Number</span>
                    <input
                      value={userPhone}
                      onChange={(e) => setUserPhone(e.target.value)}
                      className="w-full h-11 px-4 rounded-full bg-pb-paper border border-pb-border text-sm text-pb-ink font-normal"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-pb-ink-muted">
                    <span>Buyer Role</span>
                    <input
                      disabled
                      value="Business Buyer"
                      className="w-full h-11 px-4 rounded-full bg-pb-mist border border-pb-border text-sm text-pb-ink-muted font-normal"
                    />
                  </label>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1.5 text-xs font-semibold text-pb-ink-muted">
                    <span>Business Name</span>
                    <input
                      value={profileDraft.businessName}
                      onChange={(e) =>
                        setProfileDraft((d) => ({ ...d, businessName: e.target.value }))
                      }
                      className="w-full h-11 px-4 rounded-full bg-pb-paper border border-pb-border text-sm text-pb-ink font-normal"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-pb-ink-muted">
                    <span>Business Type</span>
                    <select
                      value={profileDraft.businessType}
                      onChange={(e) =>
                        setProfileDraft((d) => ({
                          ...d,
                          businessType: e.target.value as BuyerProfile["businessType"],
                        }))
                      }
                      className="w-full h-11 px-4 rounded-full bg-pb-paper border border-pb-border text-sm text-pb-ink font-normal"
                    >
                      <option value="retailer">Retailer</option>
                      <option value="wholesaler">Wholesaler</option>
                      <option value="exporter">Exporter</option>
                      <option value="hospitality">Hospitality</option>
                      <option value="institutional">Institutional / GeM</option>
                    </select>
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-pb-ink-muted">
                    <span>Business Address / Location</span>
                    <input
                      value={profileDraft.location}
                      onChange={(e) =>
                        setProfileDraft((d) => ({ ...d, location: e.target.value }))
                      }
                      className="w-full h-11 px-4 rounded-full bg-pb-paper border border-pb-border text-sm text-pb-ink font-normal"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-pb-ink-muted">
                    <span>GSTIN (Optional)</span>
                    <input
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value)}
                      className="w-full h-11 px-4 rounded-full bg-pb-paper border border-pb-border font-mono text-sm text-pb-ink font-normal"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-pb-ink-muted">
                    <span>Sourcing Category</span>
                    <input
                      value={profileDraft.businessCategory}
                      onChange={(e) =>
                        setProfileDraft((d) => ({ ...d, businessCategory: e.target.value }))
                      }
                      className="w-full h-11 px-4 rounded-full bg-pb-paper border border-pb-border text-sm text-pb-ink font-normal"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-pb-ink-muted">
                    <span>Expected Monthly Volume</span>
                    <input
                      value={profileDraft.expectedMonthlyQty}
                      onChange={(e) =>
                        setProfileDraft((d) => ({ ...d, expectedMonthlyQty: e.target.value }))
                      }
                      className="w-full h-11 px-4 rounded-full bg-pb-paper border border-pb-border text-sm text-pb-ink font-normal"
                    />
                  </label>
                </div>
              )}

              <div className="pt-2 flex flex-wrap gap-3">
                <PillButton type="submit" variant="zest">
                  {savingProfile ? "Saving..." : "Save Changes"}
                </PillButton>
                <PillButton variant="glass" onClick={() => onNavigate("/buyer/settings")}>
                  Account Settings
                </PillButton>
              </div>
            </form>
          </div>
        )}

        {/* ==================== 11. ACCOUNT SETTINGS ==================== */}
        {route === "settings" && (
          <div className="max-w-2xl space-y-6">
            <div>
              <h1 className="display-pb text-3xl text-pb-ink">Account Settings</h1>
              <p className="text-sm text-pb-ink-muted mt-1">
                Customize language, notifications, and appearance preferences.
              </p>
            </div>

            {/* Language */}
            <div className="pallet-glass rounded-[24px] border border-pb-border p-6 shadow-card space-y-4">
              <div className="flex items-center gap-2.5">
                <Languages className="size-5 text-pb-ink" />
                <h2 className="text-base font-bold text-pb-ink">Language Preferences</h2>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => onSelectLanguage(l.code)}
                    className={`h-11 rounded-full border text-sm font-semibold transition-colors cursor-pointer ${
                      language === l.code
                        ? "bg-pb-zest border-pb-zest text-[#0c1a3d]"
                        : "bg-pb-paper border-pb-border text-pb-ink hover:bg-pb-mist"
                    }`}
                  >
                    {l.nativeLabel}
                  </button>
                ))}
              </div>
            </div>

            {/* Appearance */}
            <div className="pallet-glass rounded-[24px] border border-pb-border p-6 shadow-card flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-pb-ink">Appearance</h2>
                <p className="text-xs text-pb-ink-muted mt-0.5">
                  Currently using {theme === "dark" ? "Dark" : "Light"} mode.
                </p>
              </div>
              <ThemeToggle theme={theme} onToggle={onToggleTheme} className="size-11" />
            </div>

            {/* Notifications */}
            <div className="pallet-glass rounded-[24px] border border-pb-border p-6 shadow-card space-y-4">
              <div className="flex items-center gap-2.5">
                <Bell className="size-5 text-pb-ink" />
                <h2 className="text-base font-bold text-pb-ink">Notifications</h2>
              </div>
              <div className="space-y-3">
                <ToggleRow
                  label="Quotation responses & counter-offers"
                  checked={notifQuotes}
                  onChange={setNotifQuotes}
                />
                <ToggleRow
                  label="Order production & shipping updates"
                  checked={notifOrders}
                  onChange={setNotifOrders}
                />
                <ToggleRow
                  label="New artisan cluster collection drops"
                  checked={notifDrops}
                  onChange={setNotifDrops}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 6. PROFESSIONAL FOOTER */}
      <BuyerFooter onNavigate={onNavigate} basePath={catalogBase} />

      {/* REQUEST QUOTATION MODAL */}
      {quoteProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Request bulk quotation"
          className="fixed inset-0 z-50 bg-[#0c1a3d]/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={submitQuote}
            className="w-full sm:max-w-lg bg-pb-paper border border-pb-border sm:rounded-[28px] rounded-t-[28px] p-6 space-y-4 shadow-float text-pb-ink"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ImageWithFallback
                  src={quoteProduct.imageUrl}
                  alt={quoteProduct.titleEn}
                  className="size-12 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-pb-ink">Request Bulk Quotation</h2>
                  <p className="text-xs text-pb-ink-muted truncate">
                    {quoteProduct.titleEn} · {quoteProduct.artisanName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuoteProduct(null)}
                className="p-2 rounded-full hover:bg-pb-mist cursor-pointer shrink-0"
                aria-label="Close quote form"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {quoteError && (
              <div
                role="alert"
                className="rounded-2xl border border-pb-tangerine/40 bg-pb-tangerine/15 px-4 py-2.5 text-xs font-medium text-pb-ink"
              >
                {quoteError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-semibold text-pb-ink-muted">
                <span>Required Qty (MOQ {quoteProduct.moq})</span>
                <input
                  type="number"
                  min={1}
                  value={quoteQty}
                  onChange={(e) => {
                    setQuoteQty(Math.max(1, Number(e.target.value)));
                    setQuoteError(null);
                  }}
                  className="w-full h-11 px-4 rounded-full bg-pb-mist border border-pb-border font-mono text-sm text-pb-ink"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-pb-ink-muted">
                <span>Target Price / Unit (₹)</span>
                <input
                  type="number"
                  min={50}
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(Math.max(50, Number(e.target.value)))}
                  className="w-full h-11 px-4 rounded-full bg-pb-mist border border-pb-border font-mono text-sm text-pb-ink"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-pb-ink-muted">
                <span>Delivery Location</span>
                <input
                  value={quoteLocation}
                  onChange={(e) => setQuoteLocation(e.target.value)}
                  className="w-full h-11 px-4 rounded-full bg-pb-mist border border-pb-border text-sm text-pb-ink font-normal"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-pb-ink-muted">
                <span>Expected Delivery Date</span>
                <input
                  type="date"
                  value={quoteDate}
                  onChange={(e) => setQuoteDate(e.target.value)}
                  className="w-full h-11 px-4 rounded-full bg-pb-mist border border-pb-border text-sm text-pb-ink font-normal"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs font-semibold text-pb-ink-muted">
              <span>Additional Requirements</span>
              <textarea
                rows={3}
                value={quoteMsg}
                onChange={(e) => setQuoteMsg(e.target.value)}
                className="w-full p-4 rounded-2xl bg-pb-mist border border-pb-border text-sm text-pb-ink font-normal"
              />
            </label>

            <div className="flex items-center justify-between pt-2 text-xs text-pb-ink-muted">
              <span>
                Est. Total:{" "}
                <strong className="font-mono text-pb-ink text-sm">
                  ₹{(quoteQty * quotePrice).toLocaleString("en-IN")}
                </strong>
              </span>
              <PillButton type="submit" variant="zest" size="sm">
                {quoteSubmitting ? "Submitting..." : "Submit Request"}
              </PillButton>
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
  ownProduct = false,
  hideSave = false,
  onToggleSave,
  onOpen,
  onQuote,
}: {
  product: CatalogProduct;
  saved: boolean;
  ownProduct?: boolean;
  hideSave?: boolean;
  onToggleSave: () => void;
  onOpen: () => void;
  onQuote: () => void;
}) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-[20px] border border-pb-border bg-pb-paper shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-float">
      <div className="relative aspect-[4/3] overflow-hidden bg-pb-mist">
        <button type="button" onClick={onOpen} className="block h-full w-full cursor-pointer">
          <ImageWithFallback
            src={product.imageUrl}
            alt={product.titleEn}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </button>

        {ownProduct ? (
          <span className="absolute left-3 top-3 rounded-full bg-pb-ink/90 text-pb-paper px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
            Your Product
          </span>
        ) : product.isFeatured ? (
          <span className="absolute left-3 top-3 rounded-full bg-pb-paper/90 backdrop-blur-sm border border-pb-border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-pb-ink">
            Featured
          </span>
        ) : null}

        {!ownProduct && !hideSave && (
          <button
            type="button"
            onClick={onToggleSave}
            aria-label={saved ? "Remove from saved products" : "Save product"}
            className={`absolute right-3 top-3 grid size-9 place-items-center rounded-full backdrop-blur-md border transition-colors cursor-pointer ${
              saved
                ? "bg-pb-zest text-[#0c1a3d] border-pb-zest"
                : "bg-pb-paper/90 text-pb-ink border-pb-border hover:bg-pb-paper"
            }`}
          >
            <Heart className={`size-4 ${saved ? "fill-current" : ""}`} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <button type="button" onClick={onOpen} className="text-left space-y-1 cursor-pointer">
          <p className="text-[11px] font-bold uppercase tracking-wider text-pb-ink-muted">
            {product.categorySlug.replace("-", " ")} · {product.state}
          </p>
          <h3 className="text-[15px] font-bold leading-snug text-pb-ink line-clamp-2">
            {product.titleEn}
          </h3>
          <p className="flex items-center gap-1.5 text-xs text-pb-ink-muted truncate">
            <User className="size-3 shrink-0" />
            <span>Artisan: {product.artisanName}</span>
          </p>
        </button>

        <div className="mt-auto space-y-3 pt-3 border-t border-pb-border">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono text-xl font-bold tabular-nums text-pb-ink">
              ₹{product.price.toLocaleString("en-IN")}
              <span className="font-sans text-[11px] font-medium text-pb-ink-muted">
                {" "}
                / piece
              </span>
            </p>
            <p className="text-[11px] font-semibold text-pb-ink-muted whitespace-nowrap">
              MOQ: {product.moq}
            </p>
          </div>

          {ownProduct ? (
            <button
              type="button"
              onClick={onOpen}
              className="w-full h-9 rounded-full border border-pb-border bg-pb-paper hover:bg-pb-mist text-xs font-semibold text-pb-ink transition-colors cursor-pointer"
            >
              View Product
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpen}
                className="h-9 rounded-full border border-pb-border bg-pb-paper hover:bg-pb-mist text-xs font-semibold text-pb-ink transition-colors cursor-pointer"
              >
                View Product
              </button>
              <button
                type="button"
                onClick={onQuote}
                className="h-9 rounded-full bg-pb-ink hover:bg-pb-zest text-pb-paper hover:text-[#0c1a3d] text-xs font-semibold transition-colors cursor-pointer"
              >
                Request Quote
              </button>
            </div>
          )}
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
    <div className="p-3 rounded-2xl bg-pb-mist border border-pb-border">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-pb-ink-muted">
        {label}
      </p>
      <p className={`text-xs font-semibold text-pb-ink mt-0.5 break-words ${mono ? "font-mono" : ""}`}>
        {value}
      </p>
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
      <span className="text-sm font-medium text-pb-ink">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer ${
          checked ? "bg-pb-zest" : "bg-pb-border"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-xs transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </label>
  );
}
