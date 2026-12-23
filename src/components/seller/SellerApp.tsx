import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Camera,
  Check,
  Copy,
  Edit3,
  Eye,
  FileJson,
  Globe,
  Grid,
  Home,
  Inbox,
  Languages,
  List,
  Menu,
  MessageSquare,
  Minus,
  Package,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
  Undo2,
  Upload,
  User,
  X,
} from "lucide-react";
import { LANGUAGES } from "../../i18n/translations.ts";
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
import { VoiceButton } from "../VoiceButton.tsx";
import { PricingAssistantPage } from "./PricingAssistantPage.tsx";
import { interpolate, SELLER_I18N } from "./sellerI18n.ts";
import { StandaloneStudio } from "./StandaloneStudio.tsx";
import "./seller.css";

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
    activeArtisan,
    language,
    onSelectLanguage,
    products,
    inquiries,
    orders,
    messages,
    notifications,
    onOpenWizard,
    onProductUpdated,
    onProductDeleted,
    onInquiryUpdated,
    onOrderUpdated,
    onMessageSent,
    onNotificationRead,
    onArtisanUpdated,
  } = props;

  const s = SELLER_I18N[language];

  // Strictly scope all business data to ONLY the currently authenticated artisan
  const myProducts = useMemo(
    () => products.filter((p) => p.artisanId === activeArtisan.id),
    [products, activeArtisan.id]
  );
  const myInquiries = useMemo(
    () => inquiries.filter((i) => i.artisanId === activeArtisan.id),
    [inquiries, activeArtisan.id]
  );
  const myOrders = useMemo(
    () => orders.filter((o) => o.artisanId === activeArtisan.id),
    [orders, activeArtisan.id]
  );
  const myMessages = useMemo(
    () => messages.filter((m) => m.artisanId === activeArtisan.id),
    [messages, activeArtisan.id]
  );
  const myNotifications = useMemo(
    () => notifications.filter((n) => n.artisanId === activeArtisan.id && !n.read),
    [notifications, activeArtisan.id]
  );

  // Check Gemini API availability once from /api/health
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  useEffect(() => {
    api
      .health()
      .then((res) => setGeminiConfigured(Boolean(res.geminiConfigured)))
      .catch(() => setGeminiConfigured(false));
  }, []);

  // Sub-section inside /seller/orders to strictly separate Enquiries from Confirmed Orders
  const [orderSection, setOrderSection] = useState<"enquiries" | "orders">("enquiries");
  const [enquiryTab, setEnquiryTab] = useState<"all" | BuyerInquiry["status"]>("all");
  const [orderStatusTab, setOrderStatusTab] = useState<"all" | MarketplaceOrder["status"]>("all");

  // LHS Sidebar drawer toggle state
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Toast notifications
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);
  function showToast(text: string, type: "success" | "error" = "success") {
    setToast({ text, type });
    window.setTimeout(() => setToast((cur) => (cur?.text === text ? null : cur)), 3200);
  }

  // Products management state
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [prodSearch, setProdSearch] = useState("");
  const [prodCat, setProdCat] = useState<CraftCategory | "all">("all");
  const [prodStatus, setProdStatus] = useState<"all" | "published" | "draft" | "out_of_stock">("all");
  const [deletedUndo, setDeletedUndo] = useState<Product | null>(null);
  const [gemModal, setGemModal] = useState<{ notice: string; payload: Record<string, unknown> } | null>(null);
  const [detailModal, setDetailModal] = useState<Product | null>(null);
  const [editModal, setEditModal] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState({
    titleEn: "",
    titleHi: "",
    descEn: "",
    descHi: "",
    category: "textile" as CraftCategory,
    materialsCsv: "",
    dimensions: "",
    productionDays: 10,
    price: 0,
    wholesalePrice: 0,
    moq: 1,
    stock: 0,
  });
  const [editSaving, setEditSaving] = useState(false);

  // Enquiries quotation modal
  const [counterModal, setCounterModal] = useState<BuyerInquiry | null>(null);
  const [counterPrice, setCounterPrice] = useState(0);
  const [counterDays, setCounterDays] = useState(10);
  const [counterNote, setCounterNote] = useState("");

  // Messages state
  const [chatText, setChatText] = useState("");
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);

  // Profile editor state (synced when activeArtisan changes)
  const [profileForm, setProfileForm] = useState({
    name: activeArtisan.name,
    businessName: activeArtisan.businessName || "",
    cluster: activeArtisan.cluster,
    state: activeArtisan.state,
    craftFocus: activeArtisan.craftFocus,
    bio: activeArtisan.bio,
    yearsOfExperience: activeArtisan.yearsOfExperience ?? 0,
    productsManufactured: activeArtisan.productsManufactured || "",
    productionCapacity: activeArtisan.productionCapacity,
    contactPhone: activeArtisan.contactPhone || activeArtisan.phoneMasked,
    certifications: activeArtisan.certifications || "",
    avatarUrl: activeArtisan.avatarUrl,
  });
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    setProfileForm({
      name: activeArtisan.name,
      businessName: activeArtisan.businessName || "",
      cluster: activeArtisan.cluster,
      state: activeArtisan.state,
      craftFocus: activeArtisan.craftFocus,
      bio: activeArtisan.bio,
      yearsOfExperience: activeArtisan.yearsOfExperience ?? 0,
      productsManufactured: activeArtisan.productsManufactured || "",
      productionCapacity: activeArtisan.productionCapacity,
      contactPhone: activeArtisan.contactPhone || activeArtisan.phoneMasked,
      certifications: activeArtisan.certifications || "",
      avatarUrl: activeArtisan.avatarUrl,
    });
  }, [activeArtisan]);

  function handleLanguageChange(nextLang: LanguageCode) {
    onSelectLanguage(nextLang);
    api.updateArtisan(activeArtisan.id, { preferredLanguage: nextLang }).catch(() => {});
  }

  // Real metrics derived strictly from the logged-in artisan's own records
  const publishedCount = myProducts.filter((p) => p.published).length;
  const draftCount = myProducts.filter((p) => !p.published).length;
  const lowStockCount = myProducts.filter((p) => p.stock < 5).length;
  const pendingEnquiriesCount = myInquiries.filter((i) => i.status === "new").length;
  const activeOrdersCount = myOrders.filter((o) => o.status !== "completed").length;
  const recordedSales = myOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const avgOrderValue = myOrders.length > 0 ? Math.round(recordedSales / myOrders.length) : 0;

  // Analytics chart state (dynamic metric toggle & hovered month)
  const [chartMetric, setChartMetric] = useState<"amount" | "ordersCount" | "enquiriesCount">("amount");
  const [hoveredMonthKey, setHoveredMonthKey] = useState<string | null>(null);

  // Accurate chronological analytics timeline built strictly from real orders & enquiries
  const monthlySalesData = useMemo(() => {
    const locale = language === "hi" ? "hi-IN" : language === "gu" ? "gu-IN" : "en-IN";
    const map = new Map<
      string,
      { key: string; month: string; sortTime: number; amount: number; ordersCount: number; enquiriesCount: number; unitsSold: number }
    >();

    const ensureBucket = (rawDate: string) => {
      const d = new Date(rawDate);
      const valid = !Number.isNaN(d.getTime());
      const key = valid
        ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
        : "unknown";
      if (!map.has(key)) {
        const label = valid
          ? d.toLocaleDateString(locale, { month: "short", year: "2-digit" })
          : s.common.noData;
        const sortTime = valid ? new Date(d.getFullYear(), d.getMonth(), 1).getTime() : 0;
        map.set(key, { key, month: label, sortTime, amount: 0, ordersCount: 0, enquiriesCount: 0, unitsSold: 0 });
      }
      return map.get(key)!;
    };

    myOrders.forEach((o) => {
      const b = ensureBucket(o.createdAt);
      b.amount += o.totalAmount;
      b.ordersCount += 1;
      b.unitsSold += o.quantity;
    });

    myInquiries.forEach((inq) => {
      const b = ensureBucket(inq.createdAt);
      b.enquiriesCount += 1;
    });

    return Array.from(map.values()).sort((a, b) => a.sortTime - b.sortTime);
  }, [myOrders, myInquiries, language, s.common.noData]);

  // Actionable AI Business Recommendations from actual data
  const recommendations = useMemo(() => {
    const tips: Array<{ text: string; actionLabel: string; onClick: () => void }> = [];
    if (pendingEnquiriesCount > 0) {
      tips.push({
        text: interpolate(s.dashboard.tipPendingEnquiry, { count: pendingEnquiriesCount }),
        actionLabel: s.nav.enquiries,
        onClick: () => {
          setOrderSection("enquiries");
          setEnquiryTab("new");
          onNavigate("/seller/orders");
        },
      });
    }
    if (draftCount > 0) {
      tips.push({
        text: interpolate(s.dashboard.tipUnpublished, { count: draftCount }),
        actionLabel: s.nav.products,
        onClick: () => {
          setProdStatus("draft");
          onNavigate("/seller/products");
        },
      });
    }
    if (lowStockCount > 0) {
      tips.push({
        text: interpolate(s.dashboard.tipLowStock, { count: lowStockCount }),
        actionLabel: s.nav.products,
        onClick: () => {
          setProdStatus("all");
          onNavigate("/seller/products");
        },
      });
    }
    tips.push({
      text: s.dashboard.tipStudioUpgrade,
      actionLabel: s.nav.studio,
      onClick: () => onNavigate("/seller/studio"),
    });
    return tips;
  }, [pendingEnquiriesCount, draftCount, lowStockCount, s, onNavigate]);

  // Product filtering
  const filteredProducts = useMemo(() => {
    return myProducts.filter((p) => {
      if (prodCat !== "all" && p.category !== prodCat) return false;
      if (prodStatus === "published" && !p.published) return false;
      if (prodStatus === "draft" && p.published) return false;
      if (prodStatus === "out_of_stock" && p.stock > 0) return false;
      if (!prodSearch.trim()) return true;
      const q = prodSearch.toLowerCase();
      return (
        p.titleEn.toLowerCase().includes(q) ||
        p.titleHi.toLowerCase().includes(q) ||
        p.materials.join(" ").toLowerCase().includes(q) ||
        s.categories[p.category].toLowerCase().includes(q)
      );
    });
  }, [myProducts, prodCat, prodStatus, prodSearch, s.categories]);

  // Sidebar items (separating Buyer Enquiries and Orders cleanly)
  const navItems: Array<{
    key: string;
    label: string;
    icon: React.ReactNode;
    active: boolean;
    badge?: number;
    onClick: () => void;
    mobilePrimary?: boolean;
  }> = [
    {
      key: "dashboard",
      label: s.nav.dashboard,
      icon: <Home className="w-4 h-4" />,
      active: route === "dashboard",
      onClick: () => onNavigate("/seller/dashboard"),
      mobilePrimary: true,
    },
    {
      key: "products",
      label: s.nav.products,
      icon: <Package className="w-4 h-4" />,
      active: route === "products",
      badge: myProducts.length || undefined,
      onClick: () => onNavigate("/seller/products"),
      mobilePrimary: true,
    },
    {
      key: "studio",
      label: s.nav.studio,
      icon: <Camera className="w-4 h-4" />,
      active: route === "studio",
      onClick: () => onNavigate("/seller/studio"),
      mobilePrimary: true,
    },
    {
      key: "pricing",
      label: s.nav.pricing,
      icon: <TrendingUp className="w-4 h-4" />,
      active: route === "pricing",
      onClick: () => onNavigate("/seller/pricing"),
    },
    {
      key: "enquiries",
      label: s.nav.enquiries,
      icon: <Inbox className="w-4 h-4" />,
      active: route === "orders" && orderSection === "enquiries",
      badge: pendingEnquiriesCount || undefined,
      onClick: () => {
        setOrderSection("enquiries");
        onNavigate("/seller/orders");
      },
      mobilePrimary: true,
    },
    {
      key: "orders",
      label: s.nav.orders,
      icon: <ShoppingBag className="w-4 h-4" />,
      active: route === "orders" && orderSection === "orders",
      badge: activeOrdersCount || undefined,
      onClick: () => {
        setOrderSection("orders");
        onNavigate("/seller/orders");
      },
    },
    {
      key: "messages",
      label: s.nav.messages,
      icon: <MessageSquare className="w-4 h-4" />,
      active: route === "messages",
      onClick: () => onNavigate("/seller/messages"),
    },
    {
      key: "analytics",
      label: s.nav.analytics,
      icon: <BarChart3 className="w-4 h-4" />,
      active: route === "analytics",
      onClick: () => onNavigate("/seller/analytics"),
    },
    {
      key: "profile",
      label: s.nav.profile,
      icon: <User className="w-4 h-4" />,
      active: route === "profile",
      onClick: () => onNavigate("/seller/profile"),
      mobilePrimary: true,
    },
  ];

  // Product actions
  function openEditProduct(p: Product) {
    setEditModal(p);
    setEditForm({
      titleEn: p.titleEn,
      titleHi: p.titleHi,
      descEn: p.descriptionEn,
      descHi: p.descriptionHi,
      category: p.category,
      materialsCsv: p.materials.join(", "),
      dimensions: p.dimensions || "",
      productionDays: p.productionDays || 10,
      price: p.price,
      wholesalePrice: p.wholesalePrice ?? Math.round(p.price * 0.9),
      moq: p.moq,
      stock: p.stock,
    });
  }

  async function saveEditProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editModal) return;
    if (!editForm.titleEn.trim()) {
      showToast(s.products.validationTitleRequired, "error");
      return;
    }
    if (editForm.price <= 0) {
      showToast(s.products.validationPricePositive, "error");
      return;
    }
    setEditSaving(true);
    try {
      const { product } = await api.updateProduct(editModal.id, {
        titleEn: editForm.titleEn.trim(),
        titleHi: editForm.titleHi.trim() || editForm.titleEn.trim(),
        descriptionEn: editForm.descEn.trim(),
        descriptionHi: editForm.descHi.trim(),
        category: editForm.category,
        materials: editForm.materialsCsv
          .split(",")
          .map((m) => m.trim())
          .filter(Boolean),
        dimensions: editForm.dimensions.trim(),
        productionDays: Math.max(1, editForm.productionDays),
        price: Math.round(editForm.price),
        wholesalePrice: Math.round(editForm.wholesalePrice),
        moq: Math.max(1, editForm.moq),
        stock: Math.max(0, editForm.stock),
      });
      onProductUpdated(product);
      setEditModal(null);
      showToast(s.products.updatedToast);
    } catch (err) {
      showToast(err instanceof Error ? err.message : s.common.errorGeneric, "error");
    } finally {
      setEditSaving(false);
    }
  }

  async function adjustStock(p: Product, delta: number) {
    const nextStock = Math.max(0, p.stock + delta);
    try {
      const { product } = await api.updateProduct(p.id, { stock: nextStock });
      onProductUpdated(product);
    } catch (err) {
      showToast(err instanceof Error ? err.message : s.common.errorGeneric, "error");
    }
  }

  async function handleDuplicate(p: Product) {
    try {
      const { product } = await api.createProduct({
        ...p,
        titleEn: `${p.titleEn} (Copy)`,
        published: false,
        status: "draft",
      });
      onProductUpdated(product);
      showToast(s.common.successGeneric);
    } catch (err) {
      showToast(err instanceof Error ? err.message : s.common.errorGeneric, "error");
    }
  }

  async function handleDelete(p: Product) {
    if (!window.confirm(s.common.confirmDelete)) return;
    try {
      await api.deleteProduct(p.id);
      setDeletedUndo(p);
      onProductDeleted(p.id);
      showToast(s.products.deletedToast);
    } catch (err) {
      showToast(err instanceof Error ? err.message : s.common.errorGeneric, "error");
    }
  }

  async function handleUndo() {
    if (!deletedUndo) return;
    try {
      const { product } = await api.createProduct(deletedUndo);
      onProductUpdated(product);
      setDeletedUndo(null);
    } catch {
      showToast(s.common.errorGeneric, "error");
    }
  }

  // Enquiry actions
  async function handleAcceptEnquiry(inq: BuyerInquiry) {
    try {
      const res = await api.respondInquiry(inq.id, {
        status: "accepted",
        actor: "seller",
        artisanResponse: s.enquiries.defaultAcceptMsg,
      });
      onInquiryUpdated(res.inquiry, res.createdOrder);
      showToast(s.enquiries.acceptedToast);
    } catch (err) {
      showToast(err instanceof Error ? err.message : s.common.errorGeneric, "error");
    }
  }

  async function handleRejectEnquiry(inq: BuyerInquiry) {
    try {
      const res = await api.respondInquiry(inq.id, {
        status: "declined",
        actor: "seller",
        artisanResponse: s.enquiries.defaultDeclineMsg,
      });
      onInquiryUpdated(res.inquiry);
      showToast(s.enquiries.rejectedToast);
    } catch (err) {
      showToast(err instanceof Error ? err.message : s.common.errorGeneric, "error");
    }
  }

  async function handleSendCounter() {
    if (!counterModal) return;
    if (counterPrice <= 0) {
      showToast(s.products.validationPricePositive, "error");
      return;
    }
    try {
      const res = await api.respondInquiry(counterModal.id, {
        status: "countered",
        actor: "seller",
        counterPricePerUnit: Math.round(counterPrice),
        productionTimelineDays: Math.max(1, counterDays),
        artisanResponse:
          counterNote.trim() ||
          `₹${Math.round(counterPrice).toLocaleString("en-IN")}${s.common.perUnit} · ${counterDays} ${s.common.days}`,
      });
      onInquiryUpdated(res.inquiry, res.createdOrder);
      setCounterModal(null);
      showToast(s.enquiries.counterSentToast);
    } catch (err) {
      showToast(err instanceof Error ? err.message : s.common.errorGeneric, "error");
    }
  }

  // Order progression
  const nextOrderStep = (
    cur: MarketplaceOrder["status"]
  ): { status: MarketplaceOrder["status"]; label: string } | null => {
    if (cur === "confirmed") return { status: "in_production", label: s.orders.markProcessing };
    if (cur === "in_production") return { status: "shipped", label: s.orders.markDispatched };
    if (cur === "shipped") return { status: "completed", label: s.orders.markCompleted };
    return null;
  };

  // Messages actions
  async function handleTranslate(msg: ChatMessage) {
    setTranslatingId(msg.id);
    try {
      const { translatedText } = await api.translateMessage(msg.text, language);
      setTranslatedMap((prev) => ({ ...prev, [msg.id]: translatedText }));
    } catch {
      setTranslatedMap((prev) => ({ ...prev, [msg.id]: s.messages.translateUnavailable }));
    } finally {
      setTranslatingId(null);
    }
  }

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatText.trim()) return;
    try {
      const { message } = await api.sendMessage({
        artisanId: activeArtisan.id,
        artisanName: activeArtisan.name,
        senderRole: "seller",
        senderName: activeArtisan.businessName || activeArtisan.name,
        text: chatText.trim(),
        language,
      });
      onMessageSent(message);
      setChatText("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : s.common.errorGeneric, "error");
    }
  }

  // Profile actions
  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProfileForm((prev) => ({ ...prev, avatarUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profileForm.name.trim()) {
      showToast(s.profile.validationNameRequired, "error");
      return;
    }
    setProfileSaving(true);
    try {
      const { artisan } = await api.updateArtisan(activeArtisan.id, {
        ...profileForm,
        preferredLanguage: language,
      });
      onArtisanUpdated(artisan);
      showToast(s.profile.savedToast);
    } catch (err) {
      showToast(err instanceof Error ? err.message : s.common.errorGeneric, "error");
    } finally {
      setProfileSaving(false);
    }
  }

  function handleUseImageForNewListing(originalUrl: string, enhancedUrl: string, category: CraftCategory) {
    try {
      window.sessionStorage.setItem(
        "kalasetu_studio_handoff",
        JSON.stringify({ originalUrl, enhancedUrl, category })
      );
    } catch {
      // ignore storage limits
    }
    onOpenWizard();
  }

  const renderBadge = (status: string) => {
    const cls =
      status === "accepted" || status === "completed" || status === "published" || status === "verified"
        ? "seller-badge-success"
        : status === "countered" || status === "in_production" || status === "pending"
          ? "seller-badge-warn"
          : status === "declined" || status === "out_of_stock"
            ? "seller-badge-danger"
            : status === "shipped"
              ? "seller-badge-indigo"
              : status === "new" || status === "confirmed"
                ? "seller-badge-info"
                : "seller-badge-neutral";
    return <span className={`seller-badge ${cls}`}>{s.status[status] || status}</span>;
  };

  const displayName = activeArtisan.businessName || activeArtisan.name;

  return (
    <div className="seller-root seller-canvas min-h-screen flex flex-col">
      {/* SEPARATED FULL-WIDTH TOP NAVBAR (matching Buyer side design & theme) */}
      <header className="sticky top-0 z-30 w-full pallet-glass border-x-0 border-t-0 border-b border-pb-border text-pb-ink">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-[61px] flex items-center justify-between gap-4">
          {/* LHS: Mobile menu button + Logo */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden grid size-9 place-items-center rounded-full border border-pb-border bg-pb-paper text-pb-ink hover:bg-pb-mist cursor-pointer"
            >
              <Menu className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("/")}
              className="flex items-center gap-2.5 cursor-pointer shrink-0 rounded-full py-1 pr-2 hover:bg-pb-paper/60 transition-colors"
              title={s.backToHome}
            >
              <BrandMark className="w-8 h-8 shrink-0" />
              <div className="text-left leading-tight">
                <p className="text-base font-bold text-pb-ink tracking-tight">KalaSetu</p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-pb-ink-muted">
                  {s.brandTag}
                </p>
              </div>
            </button>
          </div>

          {/* Middle intentionally kept clean */}
          <div className="flex-1" />

          {/* RHS: Language + Profile buttons (matching Buyer side theme) */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex items-center">
              <Languages className="w-3.5 h-3.5 text-pb-ink-muted pointer-events-none absolute left-3" />
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value as LanguageCode)}
                aria-label={s.languageLabel}
                className="h-9 pl-8 pr-3 rounded-full bg-pb-paper hover:bg-pb-mist border border-pb-border text-xs font-semibold text-pb-ink cursor-pointer focus:outline-none focus:ring-2 focus:ring-pb-zest [&>option]:text-pb-ink [&>option]:bg-pb-paper"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => onNavigate("/seller/profile")}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-pb-border bg-pb-paper pl-1.5 pr-3 text-xs font-semibold text-pb-ink shadow-xs transition-colors hover:bg-pb-mist cursor-pointer shrink-0"
              title={s.nav.profile}
            >
              <img
                src={activeArtisan.avatarUrl}
                alt={activeArtisan.name}
                className="size-7 rounded-full object-cover"
              />
              <span className="hidden md:inline max-w-[116px] truncate">
                {activeArtisan.name}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Sidebar Drawer */}
      <div
        className={`lg:hidden fixed inset-0 z-50 transition-opacity duration-300 ${
          sidebarOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!sidebarOpen}
      >
        <div
          onClick={() => setSidebarOpen(false)}
          className="absolute inset-0 bg-[#0c1a3d]/45 backdrop-blur-md"
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Artist workspace menu"
          className={`relative flex h-full w-[300px] max-w-[85vw] flex-col rounded-r-3xl bg-pb-paper text-pb-ink shadow-float transition-transform duration-300 ease-out ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between gap-3 rounded-tr-3xl bg-[#0c1a3d] px-5 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <Menu className="size-5 text-pb-zest" />
              <span className="text-base font-bold tracking-tight">KalaSetu Studio</span>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="grid size-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="p-4 flex-1 flex flex-col overflow-y-auto no-scrollbar">
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                onOpenWizard();
              }}
              className="seller-btn-primary w-full min-h-[44px] mb-4 rounded-full text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{s.common.addNewProduct}</span>
            </button>

            <nav className="space-y-1 flex-1">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    item.onClick();
                  }}
                  className={`w-full min-h-[42px] px-3.5 rounded-full flex items-center gap-3 text-sm font-medium cursor-pointer transition-colors ${
                    item.active
                      ? "bg-pb-ink text-pb-paper font-semibold"
                      : "text-pb-ink hover:bg-pb-mist"
                  }`}
                >
                  <span className={item.active ? "text-pb-zest" : "text-pb-ink-muted"}>
                    {item.icon}
                  </span>
                  <span className="truncate flex-1 text-left">{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                        item.active
                          ? "bg-pb-zest text-[#0c1a3d]"
                          : "bg-pb-mist text-pb-ink"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            <div className="pt-4 mt-4 border-t border-pb-border">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  onNavigate("/buyer/dashboard");
                }}
                className="w-full h-10 px-4 rounded-full border border-pb-border bg-pb-mist/60 hover:bg-pb-mist text-xs font-semibold text-pb-ink cursor-pointer transition-colors"
              >
                {s.switchToBuyer}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Body: Permanent LHS Sidebar + Main Content */}
      <div className="flex flex-1 min-w-0">
        {/* Desktop Permanent Sidebar */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-pb-border bg-pb-paper/90 p-4 sticky top-[61px] h-[calc(100vh-61px)]">
          <button
            type="button"
            onClick={onOpenWizard}
            className="seller-btn-primary w-full min-h-[44px] mb-4 rounded-full text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{s.common.addNewProduct}</span>
          </button>

          <nav className="space-y-1 flex-1 overflow-y-auto no-scrollbar">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={item.onClick}
                className={`w-full min-h-[42px] px-3.5 rounded-full flex items-center gap-3 text-sm font-medium cursor-pointer transition-colors ${
                  item.active
                    ? "bg-pb-ink text-pb-paper font-semibold"
                    : "text-pb-ink hover:bg-pb-mist"
                }`}
              >
                <span className={item.active ? "text-pb-zest" : "text-pb-ink-muted"}>
                  {item.icon}
                </span>
                <span className="truncate flex-1 text-left">{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                      item.active
                        ? "bg-pb-zest text-[#0c1a3d]"
                        : "bg-pb-mist text-pb-ink"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="pt-4 mt-4 border-t border-pb-border">
            <button
              type="button"
              onClick={() => onNavigate("/buyer/dashboard")}
              className="w-full h-10 px-4 rounded-full border border-pb-border bg-pb-mist/60 hover:bg-pb-mist text-xs font-semibold text-pb-ink cursor-pointer transition-colors"
            >
              {s.switchToBuyer}
            </button>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex-1 min-w-0 flex flex-col pb-24 lg:pb-12">
        <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          {/* Global toast */}
          {toast && (
            <div
              className={`rounded-2xl px-4 py-3 text-xs sm:text-sm font-medium flex items-center justify-between gap-3 ${
                toast.type === "error" ? "seller-alert-danger" : "seller-alert-success"
              }`}
            >
              <span>{toast.text}</span>
              <button type="button" onClick={() => setToast(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {deletedUndo && (
            <div className="seller-hero-panel px-5 py-3.5 flex items-center justify-between gap-3 text-sm">
              <span className="truncate">
                {s.products.removedToast} &ldquo;{deletedUndo.titleEn}&rdquo;
              </span>
              <button
                type="button"
                onClick={handleUndo}
                className="seller-btn-primary px-3.5 py-1.5 rounded-full text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                {s.common.undo}
              </button>
            </div>
          )}

          {/* ============== DASHBOARD ============== */}
          {route === "dashboard" && (
            <div className="space-y-6">
              {/* Personalized Welcome */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <p className="text-xs font-semibold seller-muted">
                    {activeArtisan.cluster} · {activeArtisan.state}
                  </p>
                  <h1 className="seller-display text-3xl sm:text-4xl seller-heading">
                    {s.dashboard.greeting}, {activeArtisan.name}
                  </h1>
                  <p className="text-sm seller-muted leading-relaxed">{s.dashboard.welcomeSub}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onOpenWizard}
                    className="seller-btn-primary min-h-[46px] px-5 rounded-full text-sm flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{s.common.addNewProduct}</span>
                  </button>
                </div>
              </div>

              {/* Core Business KPIs – Circular Icon Design */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6 py-2">
                <KpiTile
                  label={s.dashboard.kpis.totalProducts}
                  value={String(myProducts.length)}
                  accent="info"
                  icon={<Package className="w-6 h-6" />}
                />
                <KpiTile
                  label={s.dashboard.kpis.publishedProducts}
                  value={String(publishedCount)}
                  accent="success"
                  icon={<Check className="w-6 h-6" />}
                />
                <KpiTile
                  label={s.dashboard.kpis.pendingEnquiries}
                  value={String(pendingEnquiriesCount)}
                  accent="warn"
                  icon={<Inbox className="w-6 h-6" />}
                />
                <KpiTile
                  label={s.dashboard.kpis.activeOrders}
                  value={String(activeOrdersCount)}
                  accent="indigo"
                  icon={<ShoppingBag className="w-6 h-6" />}
                />
              </div>

              {/* Quick Actions Hero Band (Landing Page inspired) */}
              <div className="seller-hero-panel p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#c6f03a] text-[#0c1a3d]">
                      <Sparkles className="w-3.5 h-3.5" />
                      {s.dashboard.quickActions}
                    </span>
                    <h2 className="seller-display text-2xl sm:text-3xl" style={{ color: "var(--seller-hero-ink)" }}>
                      {s.dashboard.aiTipsTitle}
                    </h2>
                    <p className="text-sm seller-hero-muted max-w-xl">{s.dashboard.aiTipsSub}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 pt-1">
                  <QuickActionCard
                    icon={<Sparkles className="w-7 h-7" />}
                    title={s.dashboard.qaCatalog}
                    sub={s.dashboard.qaCatalogSub}
                    onClick={onOpenWizard}
                    highlight
                  />
                  <QuickActionCard
                    icon={<Camera className="w-7 h-7" />}
                    title={s.dashboard.qaStudio}
                    sub={s.dashboard.qaStudioSub}
                    onClick={() => onNavigate("/seller/studio")}
                  />
                  <QuickActionCard
                    icon={<TrendingUp className="w-7 h-7" />}
                    title={s.dashboard.qaPricing}
                    sub={s.dashboard.qaPricingSub}
                    onClick={() => onNavigate("/seller/pricing")}
                  />
                  <QuickActionCard
                    icon={<Inbox className="w-7 h-7" />}
                    title={s.dashboard.qaEnquiries}
                    sub={s.dashboard.qaEnquiriesSub}
                    onClick={() => {
                      setOrderSection("enquiries");
                      onNavigate("/seller/orders");
                    }}
                  />
                </div>
              </div>

              {/* Sales Overview (only real recorded orders) + AI Recommendations */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 seller-card p-6 sm:p-7 space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="seller-icon-circle seller-icon-circle-info">
                        <BarChart3 className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="seller-display text-lg seller-heading">{s.dashboard.salesOverview}</h3>
                        <p className="text-xs seller-muted">{s.dashboard.salesSubtitle}</p>
                      </div>
                    </div>
                    <p className="font-mono text-2xl font-bold seller-heading tabular-nums shrink-0">
                      ₹{recordedSales.toLocaleString("en-IN")}
                    </p>
                  </div>

                  {myOrders.length === 0 ? (
                    <div className="seller-card-sub p-6 text-center text-xs seller-muted">
                      {s.analytics.noRevenueData}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div className="seller-card-sub p-3">
                          <span className="text-[11px] seller-muted block">{s.dashboard.kpis.totalOrdersCompleted}</span>
                          <span className="font-mono text-lg font-bold seller-heading tabular-nums">
                            {myOrders.filter((o) => o.status === "completed").length}
                          </span>
                        </div>
                        <div className="seller-card-sub p-3">
                          <span className="text-[11px] seller-muted block">{s.analytics.confirmedOrders}</span>
                          <span className="font-mono text-lg font-bold seller-heading tabular-nums">
                            {myOrders.length}
                          </span>
                        </div>
                        <div className="seller-card-sub p-3">
                          <span className="text-[11px] seller-muted block">{s.analytics.avgOrderValue}</span>
                          <span className="font-mono text-lg font-bold seller-heading tabular-nums">
                            ₹{avgOrderValue.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-2 pt-2">
                        {myOrders.slice(0, 3).map((ord) => (
                          <div key={ord.id} className="flex items-center justify-between gap-2 text-xs py-2 border-b last:border-0 seller-divider">
                            <div className="min-w-0">
                              <p className="font-semibold seller-heading truncate">{ord.productTitle}</p>
                              <p className="seller-muted truncate">{ord.buyerOrganization} · {ord.quantity} {s.common.units}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono font-bold seller-heading tabular-nums">
                                ₹{ord.totalAmount.toLocaleString("en-IN")}
                              </span>
                              {renderBadge(ord.status)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 seller-card p-6 space-y-4">
                  <h3 className="seller-display text-lg seller-heading">{s.dashboard.aiTipsTitle}</h3>
                  <div className="space-y-2.5">
                    {recommendations.map((rec, i) => (
                      <div key={i} className="seller-card-sub p-3.5 space-y-2">
                        <p className="text-xs seller-heading leading-relaxed">{rec.text}</p>
                        <button
                          type="button"
                          onClick={rec.onClick}
                          className="text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          style={{ color: "var(--seller-info)" }}
                        >
                          {rec.actionLabel}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent Products & Recent Buyer Enquiries */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="seller-card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="seller-display text-lg seller-heading">{s.dashboard.recentProducts}</h3>
                    <button
                      type="button"
                      onClick={() => onNavigate("/seller/products")}
                      className="text-xs font-semibold seller-muted hover:opacity-100 cursor-pointer"
                    >
                      {s.dashboard.viewAll} →
                    </button>
                  </div>
                  {myProducts.length === 0 ? (
                    <p className="text-xs seller-muted">{s.dashboard.noRecentProducts}</p>
                  ) : (
                    <div className="space-y-3">
                      {myProducts.slice(0, 4).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setDetailModal(p)}
                          className="w-full text-left flex items-center gap-3 p-2.5 seller-card-sub hover:border-[#477fe8] transition-colors cursor-pointer"
                        >
                          <img src={p.imageUrl} alt={p.titleEn} className="w-12 h-12 rounded-xl object-cover shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold seller-heading truncate">
                              {language === "hi" ? p.titleHi : p.titleEn}
                            </p>
                            <p className="text-xs seller-muted tabular-nums">
                              ₹{p.price.toLocaleString("en-IN")} · {s.products.stock}: {p.stock}
                            </p>
                          </div>
                          {renderBadge(p.published ? (p.stock > 0 ? "published" : "out_of_stock") : "draft")}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="seller-card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="seller-display text-lg seller-heading">{s.dashboard.recentEnquiries}</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setOrderSection("enquiries");
                        onNavigate("/seller/orders");
                      }}
                      className="text-xs font-semibold seller-muted hover:opacity-100 cursor-pointer"
                    >
                      {s.dashboard.viewAll} →
                    </button>
                  </div>
                  {myInquiries.length === 0 ? (
                    <p className="text-xs seller-muted">{s.dashboard.noRecentEnquiries}</p>
                  ) : (
                    <div className="space-y-3">
                      {myInquiries.slice(0, 4).map((inq) => (
                        <div key={inq.id} className="flex items-center justify-between gap-3 p-3 seller-card-sub">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold seller-heading truncate">{inq.productTitle}</p>
                            <p className="text-xs seller-muted truncate">
                              {inq.organization} · {inq.quantity} {s.common.units}
                            </p>
                          </div>
                          {renderBadge(inq.status)}
                        </div>
                      ))}
                    </div>
                  )}

                  {myNotifications.length > 0 && (
                    <div className="pt-3 border-t seller-divider space-y-2">
                      <p className="text-xs font-bold seller-muted uppercase tracking-wider">{s.dashboard.alertsTitle}</p>
                      {myNotifications.slice(0, 2).map((n) => (
                        <div key={n.id} className="seller-alert-info rounded-2xl p-3 space-y-2 text-xs">
                          <p className="leading-relaxed">{n.messages[language] || n.messages.en}</p>
                          <div className="flex items-center gap-2">
                            <VoiceButton text={n.messages[language] || n.messages.en} language={language} offline={false} compact label={s.common.listen} />
                            <button type="button" onClick={() => onNotificationRead(n.id)} className="underline font-semibold cursor-pointer">
                              {s.common.dismiss}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============== PRODUCTS & INVENTORY ============== */}
          {route === "products" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="space-y-1">
                  <h1 className="seller-display text-2xl sm:text-3xl seller-heading">{s.products.title}</h1>
                  <p className="text-sm seller-muted">{s.products.subtitle}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    aria-label={s.products.gridView}
                    className={`min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center cursor-pointer ${
                      viewMode === "grid" ? "seller-nav-item-active" : "seller-btn-secondary"
                    }`}
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    aria-label={s.products.listView}
                    className={`min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center cursor-pointer ${
                      viewMode === "list" ? "seller-nav-item-active" : "seller-btn-secondary"
                    }`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenWizard}
                    className="seller-btn-primary min-h-[42px] px-4 rounded-full text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{s.common.addNewProduct}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <label className="relative md:col-span-6">
                  <Search className="w-4 h-4 seller-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder={s.products.searchPlaceholder}
                    className="seller-input w-full min-h-[44px] pl-10 pr-3 text-sm"
                  />
                </label>
                <select
                  value={prodCat}
                  onChange={(e) => setProdCat(e.target.value as CraftCategory | "all")}
                  className="seller-select md:col-span-3 min-h-[44px] px-3 text-sm"
                >
                  <option value="all">{s.products.allCategories}</option>
                  {(Object.keys(s.categories) as CraftCategory[]).map((c) => (
                    <option key={c} value={c}>{s.categories[c]}</option>
                  ))}
                </select>
                <select
                  value={prodStatus}
                  onChange={(e) => setProdStatus(e.target.value as typeof prodStatus)}
                  className="seller-select md:col-span-3 min-h-[44px] px-3 text-sm"
                >
                  <option value="all">{s.products.allStatuses}</option>
                  <option value="published">{s.products.publishedOnly}</option>
                  <option value="draft">{s.products.draftOnly}</option>
                  <option value="out_of_stock">{s.products.outOfStockOnly}</option>
                </select>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="seller-card p-10 text-center space-y-3">
                  <p className="text-base font-bold seller-heading">{s.products.emptyTitle}</p>
                  <p className="text-xs seller-muted max-w-md mx-auto">{s.products.emptyDesc}</p>
                  <button
                    type="button"
                    onClick={onOpenWizard}
                    className="seller-btn-primary min-h-[44px] px-5 rounded-full text-sm cursor-pointer"
                  >
                    {s.common.addNewProduct}
                  </button>
                </div>
              ) : (
                <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5" : "space-y-3"}>
                  {filteredProducts.map((p) => {
                    const statusKey = p.published ? (p.stock > 0 ? "published" : "out_of_stock") : "draft";
                    return (
                      <article
                        key={p.id}
                        className={`seller-card overflow-hidden ${
                          viewMode === "list" ? "flex flex-col sm:flex-row items-stretch sm:items-center gap-4 p-3" : "flex flex-col"
                        }`}
                      >
                        <div className={viewMode === "list" ? "w-full sm:w-40 aspect-[4/3] rounded-2xl overflow-hidden shrink-0" : "aspect-[4/3] overflow-hidden"}>
                          <ImageWithFallback src={p.imageUrl} alt={p.titleEn} className="w-full h-full object-cover" />
                        </div>

                        <div className="p-4 flex-1 min-w-0 flex flex-col gap-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[11px] font-medium seller-muted truncate">
                                {s.categories[p.category]}
                              </p>
                              <h3 className="text-base font-bold seller-heading truncate">
                                {language === "hi" ? p.titleHi : p.titleEn}
                              </h3>
                            </div>
                            {renderBadge(statusKey)}
                          </div>

                          <p className="text-xs seller-muted line-clamp-2">
                            {language === "hi" ? p.descriptionHi : p.descriptionEn}
                          </p>

                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="seller-card-sub px-3 py-2">
                              <span className="seller-muted block text-[10px]">{s.products.sellingPrice}</span>
                              <span className="font-mono font-bold seller-heading tabular-nums">
                                ₹{p.price.toLocaleString("en-IN")}
                              </span>
                            </div>
                            <div className="seller-card-sub px-3 py-2">
                              <span className="seller-muted block text-[10px]">{s.products.wholesalePrice}</span>
                              <span className="font-mono font-bold seller-heading tabular-nums">
                                ₹{(p.wholesalePrice ?? Math.round(p.price * 0.9)).toLocaleString("en-IN")}
                              </span>
                            </div>
                          </div>

                          {/* Inventory + Material + MOQ */}
                          <div className="flex items-center justify-between gap-2 text-[11px] seller-muted">
                            <span className="truncate">
                              {s.products.material}: <strong className="seller-heading">{p.materials.slice(0, 2).join(", ") || "—"}</strong>
                            </span>
                            <span className="shrink-0 tabular-nums">
                              {s.products.moq}: <strong className="seller-heading">{p.moq}</strong>
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t seller-divider">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => adjustStock(p, -1)}
                                className="seller-btn-secondary w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
                                aria-label="Decrease stock"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-mono text-xs font-bold seller-heading min-w-[54px] text-center tabular-nums">
                                {p.stock} {s.common.units}
                              </span>
                              <button
                                type="button"
                                onClick={() => adjustStock(p, 1)}
                                className="seller-btn-secondary w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
                                aria-label="Increase stock"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                const { product } = await api.updateProduct(p.id, {
                                  published: !p.published,
                                  status: !p.published ? (p.stock > 0 ? "published" : "out_of_stock") : "draft",
                                });
                                onProductUpdated(product);
                              }}
                              className="seller-btn-ink px-3 py-1.5 rounded-full text-[11px] cursor-pointer"
                            >
                              {p.published ? s.products.unpublish : s.products.publish}
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            <button type="button" onClick={() => setDetailModal(p)} className="seller-btn-secondary px-2.5 py-1.5 rounded-full text-[11px] flex items-center gap-1 cursor-pointer">
                              <Eye className="w-3 h-3" /> {s.common.viewDetails}
                            </button>
                            <button type="button" onClick={() => openEditProduct(p)} className="seller-btn-secondary px-2.5 py-1.5 rounded-full text-[11px] flex items-center gap-1 cursor-pointer">
                              <Edit3 className="w-3 h-3" /> {s.products.editProduct}
                            </button>
                            <button type="button" onClick={() => handleDuplicate(p)} className="seller-btn-secondary px-2.5 py-1.5 rounded-full text-[11px] flex items-center gap-1 cursor-pointer">
                              <Copy className="w-3 h-3" /> {s.products.duplicate}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await api.getGemExport(p.id);
                                setGemModal({ notice: res.notice, payload: res.gemPayload });
                              }}
                              className="seller-btn-secondary px-2.5 py-1.5 rounded-full text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <FileJson className="w-3 h-3" /> {s.products.exportSchema}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(p)}
                              aria-label={s.common.delete}
                              className="seller-badge seller-badge-danger px-2.5 py-1.5 ml-auto cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ============== AI IMAGE STUDIO ============== */}
          {route === "studio" && (
            <StandaloneStudio
              products={myProducts}
              language={language}
              offlineMode={false}
              geminiConfigured={geminiConfigured}
              onProductUpdated={(p) => {
                onProductUpdated(p);
                showToast(s.studio.attachSuccess);
              }}
              onUseForNewListing={handleUseImageForNewListing}
            />
          )}

          {/* ============== AI PRICING ASSISTANT ============== */}
          {route === "pricing" && (
            <PricingAssistantPage
              products={myProducts}
              language={language}
              offlineMode={false}
              onProductUpdated={(p) => {
                onProductUpdated(p);
                showToast(s.pricing.savedPriceMsg);
              }}
            />
          )}

          {/* ============== BUYER ENQUIRIES & ORDERS (STRICTLY SEPARATE SECTIONS) ============== */}
          {route === "orders" && (
            <div className="space-y-6">
              {/* Top Section Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <h1 className="seller-display text-2xl sm:text-3xl seller-heading">
                    {orderSection === "enquiries" ? s.enquiries.title : s.orders.title}
                  </h1>
                  <p className="text-sm seller-muted">
                    {orderSection === "enquiries" ? s.enquiries.subtitle : s.orders.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-2 seller-card-sub p-1.5 rounded-full">
                  <button
                    type="button"
                    onClick={() => setOrderSection("enquiries")}
                    className={`min-h-[38px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      orderSection === "enquiries" ? "seller-nav-item-active" : "seller-muted"
                    }`}
                  >
                    <Inbox className="w-3.5 h-3.5" />
                    <span>{s.nav.enquiries}</span>
                    <span className="font-mono text-[10px] opacity-80">({myInquiries.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderSection("orders")}
                    className={`min-h-[38px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      orderSection === "orders" ? "seller-nav-item-active" : "seller-muted"
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>{s.nav.orders}</span>
                    <span className="font-mono text-[10px] opacity-80">({myOrders.length})</span>
                  </button>
                </div>
              </div>

              {/* ENQUIRIES VIEW */}
              {orderSection === "enquiries" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {(
                      [
                        { id: "all", label: s.enquiries.tabAll },
                        { id: "new", label: s.enquiries.tabNew },
                        { id: "countered", label: s.enquiries.tabCountered },
                        { id: "accepted", label: s.enquiries.tabAccepted },
                        { id: "declined", label: s.enquiries.tabDeclined },
                      ] as const
                    ).map((tb) => (
                      <button
                        key={tb.id}
                        type="button"
                        onClick={() => setEnquiryTab(tb.id)}
                        className={`min-h-[38px] px-4 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                          enquiryTab === tb.id ? "seller-nav-item-active" : "seller-btn-secondary"
                        }`}
                      >
                        {tb.label}
                      </button>
                    ))}
                  </div>

                  {myInquiries.filter((i) => enquiryTab === "all" || i.status === enquiryTab).length === 0 ? (
                    <div className="seller-card p-10 text-center space-y-2">
                      <p className="text-base font-bold seller-heading">{s.enquiries.emptyTitle}</p>
                      <p className="text-xs seller-muted">{s.enquiries.emptyDesc}</p>
                    </div>
                  ) : (
                    myInquiries
                      .filter((i) => enquiryTab === "all" || i.status === enquiryTab)
                      .map((inq) => {
                        const unitPrice = inq.counterPricePerUnit || inq.offeredPricePerUnit;
                        const enqDate = new Date(inq.createdAt).toLocaleDateString(
                          language === "hi" ? "hi-IN" : language === "gu" ? "gu-IN" : "en-IN",
                          { day: "numeric", month: "short", year: "numeric" }
                        );
                        return (
                          <div key={inq.id} className="seller-card p-5 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                              <div className="flex items-start gap-3 min-w-0">
                                <img
                                  src={inq.productImage}
                                  alt={inq.productTitle}
                                  className="w-16 h-16 rounded-2xl object-cover shrink-0"
                                />
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-semibold seller-muted">{inq.organization}</span>
                                    {renderBadge(inq.status)}
                                  </div>
                                  <p className="text-base font-bold seller-heading">{inq.productTitle}</p>
                                  <p className="text-xs seller-muted tabular-nums">
                                    {inq.buyerName} · {enqDate}
                                  </p>
                                </div>
                              </div>
                              <div className="text-left sm:text-right shrink-0">
                                <p className="text-[11px] seller-muted">{s.enquiries.totalValue}</p>
                                <p className="font-mono text-2xl font-bold seller-heading tabular-nums">
                                  ₹{(inq.quantity * unitPrice).toLocaleString("en-IN")}
                                </p>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                              <div className="seller-card-sub p-2.5">
                                <span className="seller-muted block text-[10px]">{s.enquiries.requestedQty}</span>
                                <strong className="font-mono seller-heading tabular-nums">{inq.quantity} {s.common.units}</strong>
                              </div>
                              <div className="seller-card-sub p-2.5">
                                <span className="seller-muted block text-[10px]">{s.enquiries.requestedPrice}</span>
                                <strong className="font-mono seller-heading tabular-nums">₹{inq.offeredPricePerUnit.toLocaleString("en-IN")}</strong>
                              </div>
                              <div className="seller-card-sub p-2.5 col-span-2 sm:col-span-1">
                                <span className="seller-muted block text-[10px]">{s.enquiries.enquiryDate}</span>
                                <strong className="seller-heading">{enqDate}</strong>
                              </div>
                            </div>

                            <p className="text-sm seller-heading leading-relaxed">{inq.message}</p>

                            {inq.artisanResponse && (
                              <div className="seller-card-sub px-3.5 py-2.5 text-xs">
                                <strong className="seller-muted">{s.enquiries.yourResponse}: </strong>
                                <span className="seller-heading">{inq.artisanResponse}</span>
                              </div>
                            )}

                            <div className="flex flex-wrap gap-2 pt-2 border-t seller-divider">
                              {(inq.status === "new" || inq.status === "countered") && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleAcceptEnquiry(inq)}
                                    className="seller-btn-primary min-h-[40px] px-4 rounded-full text-xs flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    {inq.status === "countered" ? s.enquiries.convertToOrderBtn : s.enquiries.acceptBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCounterModal(inq);
                                      setCounterPrice(inq.counterPricePerUnit || Math.round(inq.offeredPricePerUnit * 1.05));
                                      setCounterDays(inq.productionTimelineDays || 10);
                                      setCounterNote("");
                                    }}
                                    className="seller-btn-secondary min-h-[40px] px-4 rounded-full text-xs cursor-pointer"
                                  >
                                    {s.enquiries.sendQuoteBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRejectEnquiry(inq)}
                                    className="seller-badge seller-badge-danger min-h-[40px] px-4 text-xs cursor-pointer"
                                  >
                                    {s.enquiries.rejectBtn}
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              )}

              {/* ORDERS VIEW (STRICTLY CONFIRMED ORDERS) */}
              {orderSection === "orders" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {(
                      [
                        { id: "all", label: s.orders.tabAll },
                        { id: "confirmed", label: s.orders.tabPending },
                        { id: "in_production", label: s.orders.tabProcessing },
                        { id: "shipped", label: s.orders.tabDispatched },
                        { id: "completed", label: s.orders.tabCompleted },
                      ] as const
                    ).map((tb) => (
                      <button
                        key={tb.id}
                        type="button"
                        onClick={() => setOrderStatusTab(tb.id)}
                        className={`min-h-[38px] px-4 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                          orderStatusTab === tb.id ? "seller-nav-item-active" : "seller-btn-secondary"
                        }`}
                      >
                        {tb.label}
                      </button>
                    ))}
                  </div>

                  {myOrders.filter((o) => orderStatusTab === "all" || o.status === orderStatusTab).length === 0 ? (
                    <div className="seller-card p-10 text-center space-y-2">
                      <p className="text-base font-bold seller-heading">{s.orders.emptyTitle}</p>
                      <p className="text-xs seller-muted">{s.orders.emptyDesc}</p>
                    </div>
                  ) : (
                    myOrders
                      .filter((o) => orderStatusTab === "all" || o.status === orderStatusTab)
                      .map((ord) => {
                        const next = nextOrderStep(ord.status);
                        return (
                          <div key={ord.id} className="seller-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <img src={ord.productImage} alt={ord.productTitle} className="w-14 h-14 rounded-2xl object-cover shrink-0" />
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono text-xs seller-muted">{ord.orderNumber}</span>
                                  {renderBadge(ord.status)}
                                </div>
                                <p className="text-sm sm:text-base font-bold seller-heading truncate">{ord.productTitle}</p>
                                <p className="text-xs seller-muted truncate">
                                  {ord.buyerOrganization} · {ord.deliveryLocation} · {ord.quantity} {s.common.units}
                                </p>
                              </div>
                            </div>

                            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                              <p className="font-mono text-xl font-bold seller-heading tabular-nums">
                                ₹{ord.totalAmount.toLocaleString("en-IN")}
                              </p>
                              {next && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const { order } = await api.updateOrderStatus(ord.id, next.status);
                                    onOrderUpdated(order);
                                    showToast(s.orders.updatedToast);
                                  }}
                                  className="seller-btn-ink min-h-[40px] px-4 rounded-full text-xs cursor-pointer whitespace-nowrap"
                                >
                                  {next.label}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              )}
            </div>
          )}

          {/* ============== MESSAGES ============== */}
          {route === "messages" && (
            <div className="seller-card overflow-hidden flex flex-col h-[580px]">
              <div className="px-5 py-4 border-b seller-divider flex items-center justify-between gap-3">
                <div>
                  <h2 className="seller-display text-lg seller-heading">{s.messages.title}</h2>
                  <p className="text-xs seller-muted">{s.messages.subtitle}</p>
                </div>
                <span className="seller-badge seller-badge-info">
                  {LANGUAGES.find((l) => l.code === language)?.nativeLabel}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-3" style={{ background: "var(--seller-card-sub)" }}>
                {myMessages.length === 0 ? (
                  <p className="text-sm seller-muted text-center pt-14">{s.messages.emptyText}</p>
                ) : (
                  myMessages.map((m) => (
                    <div key={m.id} className={`flex ${m.senderRole === "seller" ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[82%] p-3.5 rounded-2xl text-sm space-y-1.5 ${
                          m.senderRole === "seller" ? "seller-hero-panel rounded-br-md" : "seller-card rounded-bl-md"
                        }`}
                      >
                        <p className={`text-[11px] font-semibold ${m.senderRole === "seller" ? "seller-hero-muted" : "seller-muted"}`}>
                          {m.senderRole === "seller" ? s.messages.youLabel : m.senderName}
                        </p>
                        <p>{m.text}</p>
                        {(translatedMap[m.id] || m.translatedText) && (
                          <p className="text-xs pt-1.5 border-t seller-divider opacity-90">
                            {translatedMap[m.id] || m.translatedText}
                          </p>
                        )}
                        {m.senderRole === "buyer" && (
                          <button
                            type="button"
                            onClick={() => handleTranslate(m)}
                            disabled={translatingId === m.id}
                            className="text-[11px] font-bold flex items-center gap-1 cursor-pointer pt-1"
                            style={{ color: "var(--seller-info)" }}
                          >
                            <Languages className="w-3 h-3" />
                            <span>{translatingId === m.id ? s.messages.translating : s.messages.translateBtn}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleSendChat} className="p-3 border-t seller-divider flex gap-2">
                <input
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder={s.messages.placeholder}
                  className="seller-input flex-1 min-h-[44px] px-4 rounded-full text-sm"
                />
                <button
                  type="submit"
                  className="seller-btn-primary min-h-[44px] px-5 rounded-full text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{s.messages.sendBtn}</span>
                </button>
              </form>
            </div>
          )}

          {/* ============== ANALYTICS ============== */}
          {route === "analytics" && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h1 className="seller-display text-2xl sm:text-3xl seller-heading">{s.analytics.title}</h1>
                <p className="text-sm seller-muted">{s.analytics.subtitle}</p>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6 py-2">
                <KpiTile
                  label={s.analytics.productViews}
                  value={String(myProducts.reduce((sum, p) => sum + p.views, 0))}
                  accent="info"
                  icon={<Eye className="w-6 h-6" />}
                />
                <KpiTile
                  label={s.analytics.totalEnquiries}
                  value={String(myInquiries.length)}
                  accent="warn"
                  icon={<Inbox className="w-6 h-6" />}
                />
                <KpiTile
                  label={s.analytics.confirmedOrders}
                  value={String(myOrders.length)}
                  accent="success"
                  icon={<Check className="w-6 h-6" />}
                />
                <KpiTile
                  label={s.analytics.avgOrderValue}
                  value={`₹${avgOrderValue.toLocaleString("en-IN")}`}
                  accent="indigo"
                  icon={<TrendingUp className="w-6 h-6" />}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-8 seller-card p-6 sm:p-7 flex flex-col gap-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="seller-icon-circle seller-icon-circle-info">
                        <BarChart3 className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="seller-display text-lg seller-heading">{s.analytics.trendTitle}</h3>
                        <p className="text-xs seller-muted">{s.dashboard.salesSubtitle}</p>
                      </div>
                    </div>

                    {/* Dynamic Metric Toggle */}
                    <div className="inline-flex items-center gap-1 p-1 seller-surface-capsule self-start sm:self-auto">
                      {(
                        [
                          { id: "amount", label: language === "hi" ? "राशि (₹)" : language === "gu" ? "રકમ (₹)" : "Revenue" },
                          { id: "ordersCount", label: s.nav.orders },
                          { id: "enquiriesCount", label: language === "hi" ? "पूछताछ" : language === "gu" ? "પૂછપરછ" : "Enquiries" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setChartMetric(opt.id)}
                          className={`min-h-[30px] px-3 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                            chartMetric === opt.id ? "seller-nav-item-active" : "seller-muted"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {monthlySalesData.length === 0 ? (
                    <div className="seller-card-sub p-10 text-center text-xs seller-muted">
                      {s.analytics.noRevenueData}
                    </div>
                  ) : (
                    (() => {
                      const rawMax = Math.max(...monthlySalesData.map((d) => d[chartMetric]), 0);
                      const maxVal =
                        chartMetric === "amount"
                          ? Math.max(1000, Math.ceil(rawMax / 5000) * 5000)
                          : Math.max(2, Math.ceil(rawMax));
                      const yTicks = [1, 0.67, 0.33, 0].map((frac) => Math.round(maxVal * frac));
                      const formatTick = (v: number) =>
                        chartMetric === "amount"
                          ? v >= 1000
                            ? `₹${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`
                            : `₹${v}`
                          : String(v);
                      const activeDatum =
                        monthlySalesData.find((d) => d.key === hoveredMonthKey) ||
                        monthlySalesData[monthlySalesData.length - 1];

                      const totalAmountAll = monthlySalesData.reduce((acc, d) => acc + d.amount, 0);
                      const totalOrdersAll = monthlySalesData.reduce((acc, d) => acc + d.ordersCount, 0);
                      const totalEnqAll = monthlySalesData.reduce((acc, d) => acc + d.enquiriesCount, 0);
                      const conversionPct =
                        totalEnqAll > 0 ? Math.min(100, Math.round((totalOrdersAll / totalEnqAll) * 100)) : 0;

                      // Compute SVG trend line points inside normalized 0..100 x 0..100 box
                      const svgPts = monthlySalesData.map((d, idx) => {
                        const x =
                          monthlySalesData.length === 1
                            ? 50
                            : ((idx + 0.5) / monthlySalesData.length) * 100;
                        const pct = maxVal > 0 ? d[chartMetric] / maxVal : 0;
                        const y = 96 - Math.max(0, Math.min(1, pct)) * 88;
                        return { x, y, key: d.key, val: d[chartMetric] };
                      });
                      const polylineStr = svgPts.map((pt) => `${pt.x},${pt.y}`).join(" ");
                      const areaPath =
                        svgPts.length > 1
                          ? `M ${svgPts[0].x},96 L ${svgPts.map((pt) => `${pt.x},${pt.y}`).join(" L ")} L ${svgPts[svgPts.length - 1].x},96 Z`
                          : "";

                      const barColor =
                        chartMetric === "amount"
                          ? "var(--seller-info)"
                          : chartMetric === "ordersCount"
                            ? "var(--seller-success)"
                            : "var(--seller-warn)";

                      return (
                        <div className="space-y-4">
                          {/* Live Detail Summary Strip (updates dynamically on hover/focus) */}
                          <div className="seller-card-sub px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: barColor }}
                              />
                              <span className="font-bold seller-heading">{activeDatum.month}</span>
                              <span className="seller-muted">·</span>
                              <span className="font-mono font-bold seller-heading tabular-nums">
                                ₹{activeDatum.amount.toLocaleString("en-IN")}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 tabular-nums seller-muted">
                              <span>
                                {s.nav.orders}: <strong className="font-mono seller-heading">{activeDatum.ordersCount}</strong>
                              </span>
                              <span>
                                {language === "hi" ? "पूछताछ" : language === "gu" ? "પૂછપરછ" : "Enquiries"}:{" "}
                                <strong className="font-mono seller-heading">{activeDatum.enquiriesCount}</strong>
                              </span>
                              <span>
                                {s.common.units}: <strong className="font-mono seller-heading">{activeDatum.unitsSold}</strong>
                              </span>
                            </div>
                          </div>

                          {/* Sober Y-Axis + Rounded Bars + Smooth SVG Trend Overlay */}
                          <div className="flex gap-3 items-stretch pt-2">
                            {/* Y-Axis Scale */}
                            <div className="flex flex-col justify-between items-end pb-7 pr-1 text-[11px] font-mono seller-muted tabular-nums shrink-0 min-w-[44px]">
                              {yTicks.map((tick, idx) => (
                                <span key={idx}>{formatTick(tick)}</span>
                              ))}
                            </div>

                            {/* Plot Area */}
                            <div className="flex-1 min-w-0 flex flex-col">
                              <div className="relative h-56">
                                {/* Subtle horizontal dashed gridlines */}
                                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                                  {yTicks.map((_, idx) => (
                                    <div
                                      key={idx}
                                      className="w-full border-t border-dashed seller-divider"
                                      style={{ opacity: idx === yTicks.length - 1 ? 0.9 : 0.55 }}
                                    />
                                  ))}
                                </div>

                                {/* Smooth SVG area + trend line */}
                                {svgPts.length > 0 && (
                                  <svg
                                    viewBox="0 0 100 100"
                                    preserveAspectRatio="none"
                                    className="absolute inset-0 w-full h-full pointer-events-none"
                                    aria-hidden="true"
                                  >
                                    {areaPath && (
                                      <path
                                        d={areaPath}
                                        fill={barColor}
                                        opacity="0.08"
                                      />
                                    )}
                                    {svgPts.length > 1 && (
                                      <polyline
                                        points={polylineStr}
                                        fill="none"
                                        stroke={barColor}
                                        strokeWidth="1.6"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        vectorEffect="non-scaling-stroke"
                                        opacity="0.8"
                                      />
                                    )}
                                  </svg>
                                )}

                                {/* Interactive rounded columns */}
                                <div
                                  className="relative z-10 grid h-full items-end gap-2 sm:gap-4 px-1"
                                  style={{ gridTemplateColumns: `repeat(${monthlySalesData.length}, minmax(0, 1fr))` }}
                                >
                                  {monthlySalesData.map((d) => {
                                    const val = d[chartMetric];
                                    const pct = maxVal > 0 ? (val / maxVal) * 100 : 0;
                                    const isActive = activeDatum.key === d.key;
                                    return (
                                      <button
                                        key={d.key}
                                        type="button"
                                        onMouseEnter={() => setHoveredMonthKey(d.key)}
                                        onFocus={() => setHoveredMonthKey(d.key)}
                                        onClick={() => setHoveredMonthKey(d.key)}
                                        className="group relative flex flex-col items-center justify-end h-full cursor-pointer focus:outline-none"
                                        aria-label={`${d.month}: ${formatTick(val)}`}
                                      >
                                        <span
                                          className={`text-[10px] font-mono tabular-nums mb-1.5 transition-opacity ${
                                            isActive ? "seller-heading font-bold opacity-100" : "seller-muted opacity-75 group-hover:opacity-100"
                                          }`}
                                        >
                                          {formatTick(val)}
                                        </span>
                                        <div
                                          className="w-full max-w-[44px] rounded-t-2xl rounded-b-sm transition-all duration-300"
                                          style={{
                                            height: `${val > 0 ? Math.max(8, Math.round(pct)) : 2}%`,
                                            backgroundColor: barColor,
                                            opacity: isActive ? 0.92 : 0.32,
                                          }}
                                        />
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* X-Axis Labels */}
                              <div
                                className="grid gap-2 sm:gap-4 px-1 pt-2.5 text-center"
                                style={{ gridTemplateColumns: `repeat(${monthlySalesData.length}, minmax(0, 1fr))` }}
                              >
                                {monthlySalesData.map((d) => {
                                  const isActive = activeDatum.key === d.key;
                                  return (
                                    <span
                                      key={d.key}
                                      className={`text-[11px] truncate transition-colors ${
                                        isActive ? "seller-heading font-bold" : "seller-muted font-medium"
                                      }`}
                                    >
                                      {d.month}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          {/* Compact Footer Totals */}
                          <div className="pt-3 border-t seller-divider flex flex-wrap items-center justify-between gap-3 text-xs seller-muted tabular-nums">
                            <span>
                              {s.dashboard.kpis.monthlySales}:{" "}
                              <strong className="font-mono seller-heading">₹{totalAmountAll.toLocaleString("en-IN")}</strong>
                            </span>
                            <span>
                              {language === "hi" ? "रूपांतरण दर" : language === "gu" ? "રૂપાંતર દર" : "Enquiry → Order"}:{" "}
                              <strong className="font-mono seller-heading">{conversionPct}%</strong>
                            </span>
                          </div>
                        </div>
                      );
                    })()
                  )}
                </div>

                <div className="lg:col-span-4 seller-card p-6 sm:p-7 space-y-5">
                  <div className="flex items-center gap-3">
                    <span className="seller-icon-circle seller-icon-circle-success">
                      <Package className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="seller-display text-lg seller-heading">{s.analytics.categoryBreakdown}</h3>
                      <p className="text-xs seller-muted tabular-nums">
                        {myProducts.length} {s.common.units}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    {(Object.keys(s.categories) as CraftCategory[])
                      .map((cat) => {
                        const items = myProducts.filter((p) => p.category === cat);
                        const stockValue = items.reduce((sum, p) => sum + p.price * p.stock, 0);
                        return { cat, count: items.length, stockValue };
                      })
                      .filter((x) => x.count > 0)
                      .sort((a, b) => b.count - a.count)
                      .map((x) => {
                        const sharePct = Math.round((x.count / Math.max(1, myProducts.length)) * 100);
                        return (
                          <div key={x.cat} className="space-y-1.5">
                            <div className="flex items-baseline justify-between gap-2 text-xs">
                              <span className="font-semibold seller-heading truncate">{s.categories[x.cat]}</span>
                              <span className="font-mono seller-muted tabular-nums shrink-0">
                                {x.count} ({sharePct}%)
                              </span>
                            </div>
                            <div className="h-2.5 rounded-full overflow-hidden" style={{ background: "var(--seller-card-sub)" }}>
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${Math.max(6, sharePct)}%`,
                                  backgroundColor: "var(--seller-success)",
                                }}
                              />
                            </div>
                            <p className="text-[11px] font-mono seller-muted tabular-nums">
                              ₹{x.stockValue.toLocaleString("en-IN")}
                            </p>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============== BUSINESS PROFILE ============== */}
          {route === "profile" && (
            <form onSubmit={handleSaveProfile} className="seller-card p-6 sm:p-8 max-w-3xl space-y-6">
              <div className="space-y-1">
                <h1 className="seller-display text-2xl sm:text-3xl seller-heading">{s.profile.title}</h1>
                <p className="text-sm seller-muted">{s.profile.subtitle}</p>
              </div>

              <div className="seller-alert-info rounded-2xl px-4 py-2.5 text-xs">
                {s.profile.privacyNote}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <img
                  src={profileForm.avatarUrl}
                  alt={profileForm.name}
                  className="w-20 h-20 rounded-3xl object-cover border seller-divider shrink-0"
                />
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="seller-display text-xl seller-heading">
                      {profileForm.businessName || profileForm.name}
                    </h2>
                    {renderBadge(activeArtisan.verifiedStatus)}
                  </div>
                  <label className="seller-btn-secondary inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full text-xs cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{s.profile.avatarUpload}</span>
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold seller-muted">{s.profile.businessName}</span>
                  <input
                    value={profileForm.businessName}
                    onChange={(e) => setProfileForm((f) => ({ ...f, businessName: e.target.value }))}
                    className="seller-input w-full min-h-[44px] px-3 text-sm"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold seller-muted">{s.profile.artisanName}</span>
                  <input
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
                    className="seller-input w-full min-h-[44px] px-3 text-sm"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold seller-muted">{s.profile.locationLabel}</span>
                  <input
                    value={profileForm.cluster}
                    onChange={(e) => setProfileForm((f) => ({ ...f, cluster: e.target.value }))}
                    className="seller-input w-full min-h-[44px] px-3 text-sm"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold seller-muted">{s.profile.stateLabel}</span>
                  <input
                    value={profileForm.state}
                    onChange={(e) => setProfileForm((f) => ({ ...f, state: e.target.value }))}
                    className="seller-input w-full min-h-[44px] px-3 text-sm"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold seller-muted">{s.profile.craftSpecialisation}</span>
                  <select
                    value={profileForm.craftFocus}
                    onChange={(e) => setProfileForm((f) => ({ ...f, craftFocus: e.target.value as CraftCategory }))}
                    className="seller-select w-full min-h-[44px] px-3 text-sm"
                  >
                    {(Object.keys(s.categories) as CraftCategory[]).map((cat) => (
                      <option key={cat} value={cat}>{s.categories[cat]}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold seller-muted">{s.profile.yearsExperience}</span>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={profileForm.yearsOfExperience}
                    onChange={(e) => setProfileForm((f) => ({ ...f, yearsOfExperience: Math.max(0, Number(e.target.value) || 0) }))}
                    className="seller-input w-full min-h-[44px] px-3 font-mono text-sm tabular-nums"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold seller-muted">{s.profile.productionCapacity}</span>
                  <input
                    value={profileForm.productionCapacity}
                    onChange={(e) => setProfileForm((f) => ({ ...f, productionCapacity: e.target.value }))}
                    className="seller-input w-full min-h-[44px] px-3 text-sm"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold seller-muted">{s.profile.contactPhone}</span>
                  <input
                    value={profileForm.contactPhone}
                    onChange={(e) => setProfileForm((f) => ({ ...f, contactPhone: e.target.value }))}
                    className="seller-input w-full min-h-[44px] px-3 text-sm"
                  />
                </label>
                <label className="space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-semibold seller-muted">{s.profile.productsManufactured}</span>
                  <input
                    value={profileForm.productsManufactured}
                    onChange={(e) => setProfileForm((f) => ({ ...f, productsManufactured: e.target.value }))}
                    className="seller-input w-full min-h-[44px] px-3 text-sm"
                  />
                </label>
                <label className="space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-semibold seller-muted">{s.profile.certifications}</span>
                  <input
                    value={profileForm.certifications}
                    onChange={(e) => setProfileForm((f) => ({ ...f, certifications: e.target.value }))}
                    placeholder={s.profile.certificationsPlaceholder}
                    className="seller-input w-full min-h-[44px] px-3 text-sm"
                  />
                </label>
                <label className="space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-semibold seller-muted">{s.profile.businessDesc}</span>
                  <textarea
                    rows={3}
                    value={profileForm.bio}
                    onChange={(e) => setProfileForm((f) => ({ ...f, bio: e.target.value }))}
                    className="seller-textarea w-full p-3 text-sm"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={profileSaving}
                className="seller-btn-primary min-h-[48px] px-6 rounded-full text-sm flex items-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{profileSaving ? s.common.loading : s.profile.saveBtn}</span>
              </button>
            </form>
          )}
        </main>
      </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="seller-mobile-nav lg:hidden fixed bottom-0 left-0 right-0 z-30 h-[66px] grid grid-cols-5">
        {navItems
          .filter((n) => n.mobilePrimary)
          .map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold cursor-pointer ${
                item.active ? "seller-heading" : "seller-muted"
              }`}
            >
              <span className={item.active ? "px-3 py-1 rounded-full bg-[#c6f03a] text-[#0c1a3d]" : ""}>
                {item.icon}
              </span>
              <span className="truncate max-w-[68px]">{item.label}</span>
            </button>
          ))}
      </nav>

      {/* Product Details Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="seller-modal-surface w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[28px] p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs seller-muted">{s.categories[detailModal.category]} · SKU {detailModal.sku}</p>
                <h3 className="seller-display text-xl seller-heading">
                  {language === "hi" ? detailModal.titleHi : detailModal.titleEn}
                </h3>
              </div>
              <button type="button" onClick={() => setDetailModal(null)} className="seller-btn-secondary p-2 rounded-full cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {detailModal.originalImageUrl && detailModal.originalImageUrl !== detailModal.imageUrl && (
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase seller-muted">{s.products.originalLabel}</span>
                  <img src={detailModal.originalImageUrl} alt="Original" className="w-full aspect-[4/3] object-cover rounded-2xl border seller-divider" />
                </div>
              )}
              <div className={`space-y-1 ${detailModal.originalImageUrl && detailModal.originalImageUrl !== detailModal.imageUrl ? "" : "sm:col-span-2"}`}>
                <span className="text-[10px] font-bold uppercase seller-muted">{s.products.enhancedLabel}</span>
                <img src={detailModal.imageUrl} alt={detailModal.titleEn} className="w-full aspect-[4/3] object-cover rounded-2xl border seller-divider" />
              </div>
            </div>

            <div className="space-y-2 text-sm seller-heading">
              <p>{language === "hi" ? detailModal.descriptionHi : detailModal.descriptionEn}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs">
                <div className="seller-card-sub p-2.5"><span className="seller-muted block">{s.products.sellingPrice}</span><strong className="font-mono">₹{detailModal.price.toLocaleString("en-IN")}</strong></div>
                <div className="seller-card-sub p-2.5"><span className="seller-muted block">{s.products.wholesalePrice}</span><strong className="font-mono">₹{(detailModal.wholesalePrice ?? Math.round(detailModal.price * 0.9)).toLocaleString("en-IN")}</strong></div>
                <div className="seller-card-sub p-2.5"><span className="seller-muted block">{s.products.stock}</span><strong className="font-mono">{detailModal.stock}</strong></div>
                <div className="seller-card-sub p-2.5"><span className="seller-muted block">{s.products.moq}</span><strong className="font-mono">{detailModal.moq}</strong></div>
              </div>
              <p className="text-xs seller-muted pt-1">
                {s.products.material}: <strong className="seller-heading">{detailModal.materials.join(", ") || "—"}</strong> · {s.products.hsnLabel}: <strong className="font-mono seller-heading">{detailModal.hsnCode}</strong>
                {detailModal.dimensions ? ` · ${s.products.dimensions}: ${detailModal.dimensions}` : ""}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t seller-divider">
              <button
                type="button"
                onClick={() => {
                  const p = detailModal;
                  setDetailModal(null);
                  openEditProduct(p);
                }}
                className="seller-btn-primary min-h-[42px] px-5 rounded-full text-sm cursor-pointer"
              >
                {s.products.editProduct}
              </button>
              <button type="button" onClick={() => setDetailModal(null)} className="seller-btn-secondary min-h-[42px] px-4 rounded-full text-sm cursor-pointer">
                {s.common.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {editModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={saveEditProduct} className="seller-modal-surface w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[28px] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="seller-display text-lg seller-heading">{s.products.editModalTitle}</h3>
              <button type="button" onClick={() => setEditModal(null)} className="seller-btn-secondary p-2 rounded-full cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="space-y-1">
                <span className="text-xs font-semibold seller-muted">{s.products.titleEn}</span>
                <input value={editForm.titleEn} onChange={(e) => setEditForm((f) => ({ ...f, titleEn: e.target.value }))} className="seller-input w-full min-h-[42px] px-3 text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold seller-muted">{s.products.titleHi}</span>
                <input value={editForm.titleHi} onChange={(e) => setEditForm((f) => ({ ...f, titleHi: e.target.value }))} className="seller-input w-full min-h-[42px] px-3 text-sm" />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-xs font-semibold seller-muted">{s.products.descEn}</span>
                <textarea rows={2} value={editForm.descEn} onChange={(e) => setEditForm((f) => ({ ...f, descEn: e.target.value }))} className="seller-textarea w-full p-3 text-sm" />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-xs font-semibold seller-muted">{s.products.descHi}</span>
                <textarea rows={2} value={editForm.descHi} onChange={(e) => setEditForm((f) => ({ ...f, descHi: e.target.value }))} className="seller-textarea w-full p-3 text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold seller-muted">{s.profile.craftSpecialisation}</span>
                <select value={editForm.category} onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value as CraftCategory }))} className="seller-select w-full min-h-[42px] px-3 text-sm">
                  {(Object.keys(s.categories) as CraftCategory[]).map((c) => <option key={c} value={c}>{s.categories[c]}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold seller-muted">{s.products.materialsCsv}</span>
                <input value={editForm.materialsCsv} onChange={(e) => setEditForm((f) => ({ ...f, materialsCsv: e.target.value }))} className="seller-input w-full min-h-[42px] px-3 text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold seller-muted">{s.products.sellingPrice} (₹)</span>
                <input type="number" min={1} value={editForm.price} onChange={(e) => setEditForm((f) => ({ ...f, price: Number(e.target.value) }))} className="seller-input w-full min-h-[42px] px-3 font-mono text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold seller-muted">{s.products.wholesalePrice} (₹)</span>
                <input type="number" min={1} value={editForm.wholesalePrice} onChange={(e) => setEditForm((f) => ({ ...f, wholesalePrice: Number(e.target.value) }))} className="seller-input w-full min-h-[42px] px-3 font-mono text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold seller-muted">{s.products.updateStock}</span>
                <input type="number" min={0} value={editForm.stock} onChange={(e) => setEditForm((f) => ({ ...f, stock: Number(e.target.value) }))} className="seller-input w-full min-h-[42px] px-3 font-mono text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold seller-muted">{s.products.moq}</span>
                <input type="number" min={1} value={editForm.moq} onChange={(e) => setEditForm((f) => ({ ...f, moq: Number(e.target.value) }))} className="seller-input w-full min-h-[42px] px-3 font-mono text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold seller-muted">{s.products.dimensions}</span>
                <input value={editForm.dimensions} onChange={(e) => setEditForm((f) => ({ ...f, dimensions: e.target.value }))} className="seller-input w-full min-h-[42px] px-3 text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold seller-muted">{s.products.productionDays}</span>
                <input type="number" min={1} value={editForm.productionDays} onChange={(e) => setEditForm((f) => ({ ...f, productionDays: Number(e.target.value) }))} className="seller-input w-full min-h-[42px] px-3 font-mono text-sm" />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t seller-divider">
              <button type="button" onClick={() => setEditModal(null)} className="seller-btn-secondary min-h-[44px] px-4 rounded-full text-sm cursor-pointer">
                {s.common.cancel}
              </button>
              <button type="submit" disabled={editSaving} className="seller-btn-primary min-h-[44px] px-5 rounded-full text-sm cursor-pointer">
                {editSaving ? s.common.loading : s.products.saveChanges}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Counter Quotation Modal */}
      {counterModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="seller-modal-surface w-full max-w-md rounded-[28px] p-6 space-y-4">
            <h3 className="seller-display text-lg seller-heading">{s.enquiries.quoteModalTitle}</h3>
            <p className="text-xs seller-muted">
              {counterModal.productTitle} · {counterModal.quantity} {s.common.units}
            </p>
            <label className="block space-y-1">
              <span className="text-xs font-semibold seller-muted">{s.enquiries.quotePriceLabel}</span>
              <input type="number" min={1} value={counterPrice} onChange={(e) => setCounterPrice(Number(e.target.value))} className="seller-input w-full min-h-[42px] px-3 font-mono text-sm" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold seller-muted">{s.enquiries.timelineLabel}</span>
              <input type="number" min={1} value={counterDays} onChange={(e) => setCounterDays(Number(e.target.value))} className="seller-input w-full min-h-[42px] px-3 font-mono text-sm" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold seller-muted">{s.enquiries.noteLabel}</span>
              <textarea rows={2} value={counterNote} onChange={(e) => setCounterNote(e.target.value)} placeholder={s.enquiries.notePlaceholder} className="seller-textarea w-full p-3 text-sm" />
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setCounterModal(null)} className="seller-btn-secondary flex-1 min-h-[44px] rounded-full text-sm cursor-pointer">
                {s.common.cancel}
              </button>
              <button type="button" onClick={handleSendCounter} className="seller-btn-primary flex-1 min-h-[44px] rounded-full text-sm cursor-pointer">
                {s.enquiries.sendOfferBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Marketplace Export Schema Modal */}
      {gemModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="seller-modal-surface w-full max-w-2xl rounded-[28px] p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="seller-display text-lg seller-heading">{s.products.exportModalTitle}</h3>
              <button type="button" onClick={() => setGemModal(null)} className="seller-btn-secondary px-3 py-1.5 rounded-full text-xs cursor-pointer">
                {s.common.close}
              </button>
            </div>
            <p className="text-xs seller-muted">{gemModal.notice}</p>
            <pre className="seller-card-sub p-4 text-xs font-mono overflow-x-auto max-h-[55vh] seller-heading">
              {JSON.stringify(gemModal.payload, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiTile({
  label,
  value,
  accent,
  icon,
}: {
  label: string;
  value: string;
  accent: "info" | "success" | "warn" | "indigo";
  icon?: React.ReactNode;
}) {
  const dotColor =
    accent === "success"
      ? "var(--seller-success)"
      : accent === "warn"
        ? "var(--seller-warn)"
        : accent === "indigo"
          ? "var(--seller-indigo)"
          : "var(--seller-info)";
  const ringBg =
    accent === "success"
      ? "var(--seller-success-bg)"
      : accent === "warn"
        ? "var(--seller-warn-bg)"
        : accent === "indigo"
          ? "var(--seller-indigo-bg)"
          : "var(--seller-info-bg)";

  if (icon) {
    return (
      <div className="seller-kpi-circle-item">
        <div
          className="seller-kpi-circle-badge"
          style={{ backgroundColor: ringBg, color: dotColor }}
        >
          {icon}
        </div>
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs font-medium seller-muted leading-snug">{label}</p>
          <p className="font-mono text-2xl sm:text-3xl font-bold seller-heading tabular-nums tracking-tight leading-tight">
            {value}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="seller-card p-5 space-y-2">
      <div className="flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: dotColor }} />
        <p className="text-xs font-medium seller-muted truncate">{label}</p>
      </div>
      <p className="font-mono text-3xl font-bold seller-heading tabular-nums">{value}</p>
    </div>
  );
}

function QuickActionCard({
  icon,
  title,
  sub,
  onClick,
  highlight = false,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
  onClick: () => void;
  highlight?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="seller-qa-circle-item cursor-pointer"
    >
      <div
        className={`seller-qa-circle-badge ${
          highlight ? "seller-qa-circle-highlight" : "seller-qa-circle-glass"
        }`}
      >
        {icon}
      </div>
      <div className="space-y-1 max-w-[180px]">
        <p className="text-sm font-bold leading-snug" style={{ color: "var(--seller-hero-ink)" }}>
          {title}
        </p>
        <p className="text-[11px] leading-snug seller-hero-muted">{sub}</p>
      </div>
    </button>
  );
}
