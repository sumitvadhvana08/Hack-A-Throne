import { useCallback, useEffect, useState } from "react";
import { AdminConsole } from "./components/admin/AdminConsole.tsx";
import { AuthCallback } from "./components/auth/AuthCallback.tsx";
import { AuthViews } from "./components/auth/AuthViews.tsx";
import { BuyerApp, type BuyerRoute } from "./components/buyer/BuyerApp.tsx";
import { LandingPage } from "./components/LandingPage.tsx";
import { SellerApp, type SellerRoute } from "./components/seller/SellerApp.tsx";
import { StudioWizard } from "./components/StudioWizard.tsx";
import { ThemeToggle, type ThemeMode } from "./components/ui/ThemeToggle.tsx";
import { useAuth } from "./context/AuthContext.tsx";
import { api } from "./lib/api.ts";
import { mergeArtisanWithOverride } from "./lib/artisanProfileStore.ts";
import { subscribeRealtimeEvents } from "./lib/realtime.ts";
import {
  enqueueOfflineListing,
  loadOfflineQueue,
  removeFromOfflineQueue,
  type QueuedListing,
} from "./lib/offlineQueue.ts";
import type {
  Artisan,
  ArtisanNotification,
  BuyerInquiry,
  BuyerProfile,
  ChatMessage,
  LanguageCode,
  MarketplaceOrder,
  Product,
  UserRole,
} from "./types/index.ts";

const EMPTY_BUYER_PROFILE: BuyerProfile = {
  id: "",
  businessName: "",
  contactPerson: "",
  businessCategory: "",
  businessType: "retailer",
  location: "",
  preferredCategories: [],
  expectedMonthlyQty: "",
  verified: false,
};

function normalizePath(raw: string): string {
  const clean = raw.split("?")[0].split("#")[0];
  if (clean.length > 1 && clean.endsWith("/")) return clean.slice(0, -1);
  return clean || "/";
}

function extractRoleParam(raw: string): "seller" | "buyer" | null {
  const queryIndex = raw.indexOf("?");
  if (queryIndex === -1) return null;
  const search = raw.slice(queryIndex + 1).split("#")[0];
  const role = new URLSearchParams(search).get("role");
  if (role === "seller" || role === "buyer") return role;
  return null;
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const [authRoleParam, setAuthRoleParam] = useState<"seller" | "buyer" | null>(() =>
    extractRoleParam(window.location.search)
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [artisans, setArtisans] = useState<Artisan[]>([]);
  const [activeArtisanId, setActiveArtisanId] = useState<string>("");
  const [buyerProfile, setBuyerProfile] = useState<BuyerProfile>(EMPTY_BUYER_PROFILE);
  const [products, setProducts] = useState<Product[]>([]);
  const [inquiries, setInquiries] = useState<BuyerInquiry[]>([]);
  const [orders, setOrders] = useState<MarketplaceOrder[]>([]);
  const [sentInquiries, setSentInquiries] = useState<BuyerInquiry[]>([]);
  const [sentOrders, setSentOrders] = useState<MarketplaceOrder[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sentMessages, setSentMessages] = useState<ChatMessage[]>([]);
  const [savedProductIds, setSavedProductIds] = useState<string[]>([]);
  const [savedArtisanIds, setSavedArtisanIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<ArtisanNotification[]>([]);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  const [language, setLanguage] = useState<LanguageCode>(() => {
    const saved = window.localStorage.getItem("kalasetu_lang");
    return saved === "hi" || saved === "gu" || saved === "en" ? saved : "en";
  });
  const {
    user: authUser,
    role: authRole,
    isAuthenticated,
    isLoading: authLoading,
    logout: authLogout,
    setFallbackRole,
  } = useAuth();
  const selectedRole: UserRole = authRole;
  const [offlineMode, setOfflineMode] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState<QueuedListing[]>(() => loadOfflineQueue());
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardInitialStep, setWizardInitialStep] = useState<1 | 2 | 3 | 4>(1);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = window.localStorage.getItem("kalasetu_theme");
    return saved === "dark" ? "dark" : "light";
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("kalasetu_theme", theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const navigate = useCallback((nextPath: string) => {
    const clean = normalizePath(nextPath);
    const roleParam = extractRoleParam(nextPath);
    if (clean === "/seller/products/new") {
      setWizardOpen(true);
      setFallbackRole("seller");
      setAuthRoleParam(null);
      setPathname("/seller/products");
      window.history.pushState({}, "", "/seller/products");
      return;
    }
    const url = roleParam ? `${clean}?role=${roleParam}` : clean;
    window.history.pushState({}, "", url);
    setAuthRoleParam(roleParam);
    setPathname(clean);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    const onPop = () => {
      setPathname(normalizePath(window.location.pathname));
      setAuthRoleParam(extractRoleParam(window.location.search));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    window.localStorage.setItem("kalasetu_lang", language);
  }, [language]);

  const handleSelectRole = useCallback(
    (role: UserRole) => {
      setFallbackRole(role);
    },
    [setFallbackRole]
  );

  const clearCachedSessionData = useCallback(() => {
    setActiveArtisanId("");
    setBuyerProfile(EMPTY_BUYER_PROFILE);
    setInquiries([]);
    setOrders([]);
    setSentInquiries([]);
    setSentOrders([]);
    setMessages([]);
    setSentMessages([]);
    setSavedProductIds([]);
    setSavedArtisanIds([]);
    setNotifications([]);
    setWizardOpen(false);
  }, []);

  const handleLogout = useCallback(async () => {
    await authLogout();
    clearCachedSessionData();
    navigate("/");
  }, [authLogout, clearCachedSessionData, navigate]);

  // Clear cached user data immediately if logout happens in another tab (storage event)
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      clearCachedSessionData();
    }
  }, [authLoading, isAuthenticated, clearCachedSessionData]);

  // Route guards driven strictly by activeRole from single AuthContext source of truth
  useEffect(() => {
    if (authLoading || loading) return;

    if (isAuthenticated && (pathname === "/login" || pathname === "/register")) {
      const dest =
        selectedRole === "buyer"
          ? "/buyer/dashboard"
          : selectedRole === "admin"
            ? "/admin"
            : "/seller/dashboard";
      navigate(dest);
      return;
    }

    if (pathname.startsWith("/buyer")) {
      if (!isAuthenticated) {
        navigate("/login?role=buyer");
      } else if (selectedRole === "seller") {
        navigate("/seller/dashboard");
      } else if (selectedRole === "admin") {
        navigate("/admin");
      }
    } else if (pathname.startsWith("/seller")) {
      if (!isAuthenticated) {
        navigate("/login?role=seller");
      } else if (selectedRole === "buyer") {
        navigate("/buyer/dashboard");
      } else if (selectedRole === "admin") {
        navigate("/admin");
      }
    }
  }, [authLoading, loading, isAuthenticated, pathname, selectedRole, navigate]);

  const loadBootstrap = useCallback(
    async (silent = false) => {
      try {
        const data = await api.bootstrap();
        const loadedArtisans = (data.artisans || []).map(mergeArtisanWithOverride);
        setArtisans(loadedArtisans);
        const backendActiveId = (data as { activeArtisanId?: string | null }).activeArtisanId;
        setActiveArtisanId((prev) => backendActiveId || prev || loadedArtisans[0]?.id || "");
        const loadedBuyer = data.buyerProfile || EMPTY_BUYER_PROFILE;
        if (authUser && authRole === "buyer") {
          setBuyerProfile({
            ...loadedBuyer,
            contactPerson:
              loadedBuyer.contactPerson && loadedBuyer.contactPerson !== "Guest"
                ? loadedBuyer.contactPerson
                : authUser.fullName || authUser.email,
            businessName:
              loadedBuyer.businessName && loadedBuyer.businessName !== "Guest Buyer"
                ? loadedBuyer.businessName
                : authUser.email,
          });
        } else {
          setBuyerProfile(loadedBuyer);
        }
        setProducts(data.products || []);
        setInquiries(data.inquiries || []);
        setOrders(data.orders || []);
        setSentInquiries(data.sentInquiries || (authRole === "buyer" ? data.inquiries || [] : []));
        setSentOrders(data.sentOrders || (authRole === "buyer" ? data.orders || [] : []));
        setMessages(data.messages || []);
        setSentMessages(data.sentMessages || (authRole === "buyer" ? data.messages || [] : []));
        setSavedProductIds(data.savedProductIds || []);
        setSavedArtisanIds(data.savedArtisanIds || []);
        setNotifications(data.notifications || []);
        setGeminiConfigured(Boolean(data.geminiConfigured));
        setLoadError(null);
      } catch (err) {
        if (!silent) {
          setLoadError(err instanceof Error ? err.message : "Failed to load marketplace data.");
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [authUser, authRole]
  );

  useEffect(() => {
    if (authLoading) return;
    void loadBootstrap(false);
  }, [authLoading, authUser?.id, authRole, loadBootstrap]);

  // Real-time SSE subscription: live messages, new/updated/deleted products, inquiries, orders & notifications
  useEffect(() => {
    if (authLoading) return;
    const isSellerOrAdmin = authRole === "seller" || authRole === "admin";
    const unsubscribe = subscribeRealtimeEvents({
      authenticated: isAuthenticated,
      onStatusChange: setRealtimeConnected,
      onReconnect: () => {
        void loadBootstrap(true);
      },
      onEvent: ({ event, data }) => {
        if (!data || typeof data !== "object") return;
        if (event === "product_created" || event === "product_updated") {
          const incoming = data as Product;
          if (!incoming.id) return;
          setProducts((prev) => {
            if (!isSellerOrAdmin && (!incoming.published || !incoming.moderated)) {
              return prev.filter((p) => p.id !== incoming.id);
            }
            const exists = prev.some((p) => p.id === incoming.id);
            return exists
              ? prev.map((p) => (p.id === incoming.id ? incoming : p))
              : [incoming, ...prev];
          });
        } else if (event === "product_deleted") {
          const { id } = data as { id?: string };
          if (!id) return;
          setProducts((prev) => prev.filter((p) => p.id !== id));
        } else if (event === "message") {
          const msg = data as ChatMessage;
          if (!msg.id) return;
          const isSelfChat =
            Boolean(activeArtisanId) &&
            Boolean(buyerProfile.id) &&
            msg.artisanId === activeArtisanId &&
            msg.buyerId === buyerProfile.id;
          if (isSelfChat) return;
          const upsert = (prev: ChatMessage[]) =>
            prev.some((m) => m.id === msg.id) ? prev.map((m) => (m.id === msg.id ? msg : m)) : [...prev, msg];
          if (authRole === "seller") {
            if (msg.artisanId === activeArtisanId) setMessages(upsert);
            if (msg.buyerId === buyerProfile.id && msg.artisanId !== activeArtisanId) setSentMessages(upsert);
          } else {
            setMessages(upsert);
            setSentMessages(upsert);
          }
        } else if (event === "messages_read") {
          const evt = data as { buyerId?: string; artisanId?: string; readerRole?: string };
          const targetSender = evt.readerRole === "buyer" ? "seller" : "buyer";
          const markRead = (prev: ChatMessage[]) =>
            prev.map((m) => {
              const matchesBuyer = !evt.buyerId || m.buyerId === evt.buyerId;
              const matchesArtisan = !evt.artisanId || m.artisanId === evt.artisanId;
              return matchesBuyer && matchesArtisan && m.senderRole === targetSender
                ? { ...m, read: true }
                : m;
            });
          setMessages(markRead);
          setSentMessages(markRead);
        } else if (event === "inquiry_updated") {
          const inq = data as BuyerInquiry;
          if (!inq.id) return;
          if (authRole === "buyer") {
            setInquiries((prev) => {
              const exists = prev.some((i) => i.id === inq.id);
              return exists ? prev.map((i) => (i.id === inq.id ? inq : i)) : [inq, ...prev];
            });
            setSentInquiries((prev) => {
              const exists = prev.some((i) => i.id === inq.id);
              return exists ? prev.map((i) => (i.id === inq.id ? inq : i)) : [inq, ...prev];
            });
          } else {
            // Seller: incoming belongs in inquiries; outgoing (buyer) belongs in sentInquiries
            if (inq.artisanId === activeArtisanId) {
              setInquiries((prev) => {
                const exists = prev.some((i) => i.id === inq.id);
                return exists ? prev.map((i) => (i.id === inq.id ? inq : i)) : [inq, ...prev];
              });
            }
            if (buyerProfile.id && inq.buyerId === buyerProfile.id) {
              setSentInquiries((prev) => {
                const exists = prev.some((i) => i.id === inq.id);
                return exists ? prev.map((i) => (i.id === inq.id ? inq : i)) : [inq, ...prev];
              });
            }
          }
        } else if (event === "order_updated") {
          const ord = data as MarketplaceOrder;
          if (!ord.id) return;
          if (authRole === "buyer") {
            setOrders((prev) => {
              const exists = prev.some((o) => o.id === ord.id);
              return exists ? prev.map((o) => (o.id === ord.id ? ord : o)) : [ord, ...prev];
            });
            setSentOrders((prev) => {
              const exists = prev.some((o) => o.id === ord.id);
              return exists ? prev.map((o) => (o.id === ord.id ? ord : o)) : [ord, ...prev];
            });
          } else {
            if (ord.artisanId === activeArtisanId) {
              setOrders((prev) => {
                const exists = prev.some((o) => o.id === ord.id);
                return exists ? prev.map((o) => (o.id === ord.id ? ord : o)) : [ord, ...prev];
              });
            }
            if (buyerProfile.id && (ord.buyerId === buyerProfile.id || (!ord.buyerId && ord.buyerOrganization === buyerProfile.businessName)) && ord.artisanId !== activeArtisanId) {
              setSentOrders((prev) => {
                const exists = prev.some((o) => o.id === ord.id);
                return exists ? prev.map((o) => (o.id === ord.id ? ord : o)) : [ord, ...prev];
              });
            }
          }
        } else if (event === "notification") {
          const notif = data as ArtisanNotification;
          if (!notif.id) return;
          setNotifications((prev) => {
            const exists = prev.some((n) => n.id === notif.id);
            return exists
              ? prev.map((n) => (n.id === notif.id ? notif : n))
              : [notif, ...prev];
          });
        }
      },
    });

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void loadBootstrap(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [authLoading, isAuthenticated, authUser?.id, authRole, activeArtisanId, buyerProfile.id, buyerProfile.businessName, loadBootstrap]);

  const fallbackArtisan: Artisan = {
    id: String(authUser?.id || "artisan-demo"),
    name: authUser?.fullName || authUser?.email || "Artisan Studio",
    businessName: authUser?.fullName ? `${authUser.fullName} Crafts` : "Artisan Studio",
    cluster: "Craft Cluster",
    state: "India",
    craftFocus: "textile",
    phoneMasked: "+91 ••••• •••••",
    preferredLanguage: language,
    verifiedGI: false,
    verifiedStatus: "pending",
    onboardedAt: new Date().toISOString().slice(0, 10),
    monthlyRevenue: 0,
    completedOrders: 0,
    activeListings: 0,
    productionCapacity: "Standard batch",
    bio: "Welcome to your KalaSetu Artisan Studio.",
    avatarUrl: "/src/assets/images/craft_banarasi_silk_1797765146892.jpg",
  };

  const activeArtisan =
    artisans.find((a) => a.id === activeArtisanId) || artisans[0] || fallbackArtisan;

  const handleArtisanUpdated = useCallback((updated: Artisan) => {
    setArtisans((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  }, []);

  const handleArtisanAuthenticated = useCallback((artisan: Artisan) => {
    const merged = mergeArtisanWithOverride(artisan);
    setArtisans((prev) => {
      const exists = prev.some((a) => a.id === merged.id);
      return exists ? prev.map((a) => (a.id === merged.id ? merged : a)) : [merged, ...prev];
    });
    setActiveArtisanId(merged.id);
  }, []);

  const handleProductCreated = useCallback((product: Product) => {
    setProducts((prev) => (prev.some((p) => p.id === product.id) ? prev.map((p) => (p.id === product.id ? product : p)) : [product, ...prev]));
  }, []);

  const handleProductUpdated = useCallback((product: Product) => {
    setProducts((prev) => prev.map((p) => (p.id === product.id ? product : p)));
  }, []);

  const handleProductDeleted = useCallback((id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const handleInquiryCreated = useCallback(
    (inq: BuyerInquiry) => {
      if (selectedRole === "seller") {
        setSentInquiries((prev) =>
          prev.some((i) => i.id === inq.id) ? prev.map((i) => (i.id === inq.id ? inq : i)) : [inq, ...prev]
        );
      } else {
        setInquiries((prev) =>
          prev.some((i) => i.id === inq.id) ? prev.map((i) => (i.id === inq.id ? inq : i)) : [inq, ...prev]
        );
        setSentInquiries((prev) =>
          prev.some((i) => i.id === inq.id) ? prev.map((i) => (i.id === inq.id ? inq : i)) : [inq, ...prev]
        );
      }
    },
    [selectedRole]
  );

  const handleInquiryUpdated = useCallback(
    (inq: BuyerInquiry, createdOrder?: MarketplaceOrder) => {
      setInquiries((prev) => prev.map((i) => (i.id === inq.id ? inq : i)));
      setSentInquiries((prev) => prev.map((i) => (i.id === inq.id ? inq : i)));
      if (createdOrder) {
        if (createdOrder.artisanId === activeArtisanId && selectedRole === "seller") {
          setOrders((prev) => (prev.some((o) => o.id === createdOrder.id) ? prev : [createdOrder, ...prev]));
        } else {
          setSentOrders((prev) => (prev.some((o) => o.id === createdOrder.id) ? prev : [createdOrder, ...prev]));
          if (selectedRole !== "seller") {
            setOrders((prev) => (prev.some((o) => o.id === createdOrder.id) ? prev : [createdOrder, ...prev]));
          }
        }
      }
    },
    [activeArtisanId, selectedRole]
  );

  const handleOrderUpdated = useCallback((ord: MarketplaceOrder) => {
    setOrders((prev) => prev.map((o) => (o.id === ord.id ? ord : o)));
    setSentOrders((prev) => prev.map((o) => (o.id === ord.id ? ord : o)));
  }, []);

  const handleMessageSent = useCallback(
    (msg: ChatMessage) => {
      const isSelfChat =
        Boolean(activeArtisanId) &&
        Boolean(buyerProfile.id) &&
        msg.artisanId === activeArtisanId &&
        msg.buyerId === buyerProfile.id;
      if (isSelfChat) return;
      const upsert = (prev: ChatMessage[]) =>
        prev.some((m) => m.id === msg.id) ? prev.map((m) => (m.id === msg.id ? msg : m)) : [...prev, msg];
      if (selectedRole === "seller") {
        if (msg.artisanId === activeArtisanId) setMessages(upsert);
        if (msg.buyerId === buyerProfile.id && msg.artisanId !== activeArtisanId) setSentMessages(upsert);
      } else {
        setMessages(upsert);
        setSentMessages(upsert);
      }
    },
    [activeArtisanId, buyerProfile.id, selectedRole]
  );

  const handleMessagesRead = useCallback(
    (filter: { artisanId?: string; buyerId?: string; readerRole: "buyer" | "seller" }) => {
      const targetSender = filter.readerRole === "buyer" ? "seller" : "buyer";
      const markRead = (prev: ChatMessage[]) =>
        prev.map((m) => {
          const matchArtisan = !filter.artisanId || m.artisanId === filter.artisanId;
          const matchBuyer = !filter.buyerId || m.buyerId === filter.buyerId;
          return matchArtisan && matchBuyer && m.senderRole === targetSender
            ? { ...m, read: true }
            : m;
        });
      setMessages(markRead);
      setSentMessages(markRead);
    },
    []
  );

  const handleNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    api.markNotificationRead(id).catch(() => {});
  }, []);

  const handleToggleSavedProduct = useCallback(async (productId: string) => {
    const res = await api.toggleSavedProduct(productId);
    setSavedProductIds(res.savedProductIds);
  }, []);

  const handleToggleSavedArtisan = useCallback(async (artisanId: string) => {
    const res = await api.toggleSavedArtisan(artisanId);
    setSavedArtisanIds(res.savedArtisanIds);
  }, []);

  const handleQueuedOffline = useCallback((draft: Partial<Product>) => {
    enqueueOfflineListing(draft);
    setOfflineQueue(loadOfflineQueue());
  }, []);

  const handleSyncQueue = useCallback(async () => {
    if (offlineMode) return;
    const current = loadOfflineQueue();
    for (const item of current) {
      try {
        const { product } = await api.createProduct({ ...item.payload, published: true });
        setProducts((prev) => [product, ...prev]);
        setOfflineQueue(removeFromOfflineQueue(item.localId));
      } catch {
        // Leave item queued for retry
      }
    }
  }, [offlineMode]);

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex flex-col items-center justify-center gap-3 text-ink">
        <div className="w-9 h-9 rounded-full border-2 border-brand border-t-transparent animate-spin" />
        <p className="text-sm font-medium text-ink-muted">Loading KalaSetu workspace...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-6 text-center gap-3">
        <p className="text-lg font-bold text-ink">Unable to connect to marketplace backend</p>
        <p className="text-sm text-ink-muted max-w-md">{loadError}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="h-10 px-5 rounded-xl bg-brand text-white text-sm font-semibold cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  // Determine route view
  const isLandingRoute =
    pathname === "/" ||
    pathname === "/features" ||
    pathname === "/how-it-works" ||
    pathname === "/login" ||
    pathname === "/register";

  const renderView = () => {
    if (isLandingRoute) {
      const initialAuthModal =
        pathname === "/login"
          ? { mode: "login" as const, role: authRoleParam }
          : pathname === "/register"
            ? { mode: "register" as const, role: authRoleParam }
            : null;
      return (
        <LandingPage
          onNavigate={navigate}
          products={products}
          artisans={artisans}
          theme={theme}
          onToggleTheme={toggleTheme}
          selectedRole={selectedRole}
          onSelectRole={handleSelectRole}
          onLogout={handleLogout}
          initialAuthModal={initialAuthModal}
          onAuthModalClosed={() => {
            if (pathname === "/login" || pathname === "/register") {
              navigate("/");
            }
          }}
        />
      );
    }

    if (pathname === "/auth/callback") {
      return (
        <AuthCallback
          onAuthenticated={(role, destination) => {
            handleSelectRole(role);
            navigate(destination);
          }}
          onBackHome={() => navigate("/")}
        />
      );
    }

    if (
      pathname === "/select-role" ||
      pathname === "/onboarding"
    ) {
      const mode = pathname === "/select-role" ? "select-role" : "onboarding";
      return (
        <AuthViews
          mode={mode}
          initialRole={authRoleParam}
          theme={theme}
          onToggleTheme={toggleTheme}
          language={language}
          onSelectLanguage={setLanguage}
          selectedRole={selectedRole}
          onSelectRole={handleSelectRole}
          activeArtisan={activeArtisan}
          buyerProfile={buyerProfile}
          onArtisanAuthenticated={handleArtisanAuthenticated}
          onBuyerProfileUpdated={setBuyerProfile}
          onNavigate={navigate}
        />
      );
    }

    if (pathname.startsWith("/seller")) {
      const seg = pathname.split("/")[2] || "dashboard";
      const valid: SellerRoute[] = [
        "dashboard",
        "products",
        "studio",
        "catalog",
        "pricing",
        "orders",
        "messages",
        "analytics",
        "profile",
        "settings",
      ];
      const sellerRoute: SellerRoute = valid.includes(seg as SellerRoute)
        ? (seg as SellerRoute)
        : "dashboard";
      return (
        <SellerApp
          route={sellerRoute}
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
          onLogout={handleLogout}
          artisans={artisans}
          activeArtisan={activeArtisan}
          onSelectArtisan={setActiveArtisanId}
          onArtisanUpdated={handleArtisanUpdated}
          language={language}
          onSelectLanguage={setLanguage}
          products={products}
          inquiries={inquiries}
          orders={orders}
          messages={messages}
          ownBuyerId={buyerProfile.id !== "guest" ? buyerProfile.id : undefined}
          notifications={notifications}
          offlineMode={offlineMode}
          onToggleOffline={() => setOfflineMode((v) => !v)}
          offlineQueue={offlineQueue}
          onSyncQueue={handleSyncQueue}
          onOpenWizard={(initialStep = 1) => {
            setWizardInitialStep(initialStep);
            setWizardOpen(true);
          }}
          onProductUpdated={handleProductUpdated}
          onProductDeleted={handleProductDeleted}
          onInquiryUpdated={handleInquiryUpdated}
          onOrderUpdated={handleOrderUpdated}
          onMessageSent={handleMessageSent}
          onMessagesRead={(buyerId) => handleMessagesRead({ buyerId, artisanId: activeArtisan.id, readerRole: "seller" })}
          realtimeConnected={realtimeConnected}
          onNotificationRead={handleNotificationRead}
        />
      );
    }

    if (pathname.startsWith("/buyer") || pathname.startsWith("/marketplace")) {
      const parts = pathname.split("/");
      const isMarketplaceAlias = pathname.startsWith("/marketplace");
      const seg = isMarketplaceAlias ? parts[2] || "explore" : parts[2] || "dashboard";
      const productId = seg === "products" ? parts[3] : undefined;
      const categorySlug = seg === "category" ? parts[3] : undefined;
      let buyerRoute: BuyerRoute = "dashboard";
      if (seg === "explore") buyerRoute = "explore";
      else if (seg === "categories") buyerRoute = "categories";
      else if (seg === "category" && categorySlug) buyerRoute = "category";
      else if (seg === "products" && productId) buyerRoute = "product-detail";
      else if (seg === "artisans") buyerRoute = "artisans";
      else if (seg === "quotations") buyerRoute = "quotations";
      else if (seg === "orders") buyerRoute = "orders";
      else if (seg === "messages") buyerRoute = "messages";
      else if (seg === "saved") buyerRoute = "saved";
      else if (seg === "profile") buyerRoute = "profile";
      else if (seg === "settings") buyerRoute = "settings";
      return (
        <BuyerApp
          route={buyerRoute}
          selectedProductId={productId}
          selectedCategorySlug={categorySlug}
          onNavigate={navigate}
          selectedRole={selectedRole}
          onLogout={handleLogout}
          theme={theme}
          onToggleTheme={toggleTheme}
          buyerProfile={buyerProfile}
          onBuyerProfileUpdated={setBuyerProfile}
          artisans={artisans}
          products={products}
          inquiries={isMarketplaceAlias && selectedRole === "seller" ? sentInquiries : inquiries}
          orders={isMarketplaceAlias && selectedRole === "seller" ? sentOrders : orders}
          messages={isMarketplaceAlias && selectedRole === "seller" ? sentMessages : messages}
          ownArtisanId={selectedRole === "seller" && activeArtisan?.id ? activeArtisan.id : undefined}
          savedProductIds={savedProductIds}
          savedArtisanIds={savedArtisanIds}
          language={language}
          onSelectLanguage={setLanguage}
          onToggleSavedProduct={handleToggleSavedProduct}
          onToggleSavedArtisan={handleToggleSavedArtisan}
          onInquiryCreated={handleInquiryCreated}
          onInquiryUpdated={handleInquiryUpdated}
          onMessageSent={handleMessageSent}
          onMessagesRead={(artisanId) => handleMessagesRead({ artisanId, readerRole: "buyer" })}
          realtimeConnected={realtimeConnected}
        />
      );
    }

    if (pathname.startsWith("/admin")) {
      return (
        <AdminConsole
          onNavigate={navigate}
          artisans={artisans}
          products={products}
          orders={orders}
          onArtisanUpdated={handleArtisanUpdated}
          onProductUpdated={handleProductUpdated}
        />
      );
    }

    // Fallback to landing page
    return (
      <LandingPage
        onNavigate={navigate}
        products={products}
        artisans={artisans}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    );
  };

  return (
    <>
      {renderView()}
      {!isLandingRoute && pathname !== "/login" && pathname !== "/register" && (
        <div className="fixed bottom-5 right-5 z-50">
          <ThemeToggle
            theme={theme}
            onToggle={toggleTheme}
            className="size-11 shadow-lg"
          />
        </div>
      )}
      {wizardOpen && (
        <StudioWizard
          artisan={activeArtisan}
          language={language}
          offlineMode={offlineMode}
          geminiConfigured={geminiConfigured}
          initialStep={wizardInitialStep}
          onClose={() => setWizardOpen(false)}
          onPublished={(product) => {
            handleProductCreated(product);
          }}
          onQueuedOffline={handleQueuedOffline}
        />
      )}
    </>
  );
}
