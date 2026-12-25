import { useEffect, useMemo, useRef, useState } from "react";
import Lenis from "lenis";
import {
  ArrowUpRight,
  Brush,
  Check,
  Heart,
  Menu,
  Palette,
  Sparkle,
  X,
} from "lucide-react";
import { gsap, MEDIA, MOTION, ScrollTrigger } from "../lib/gsapSetup.ts";
import type { Artisan, Product, UserRole } from "../types/index.ts";
import { AuthModal } from "./auth/AuthModal.tsx";
import { useAuth } from "../context/AuthContext.tsx";
import { BrandMark } from "./ui/BrandMark.tsx";
import { ThemeToggle, type ThemeMode } from "./ui/ThemeToggle.tsx";
import { UserProfileMenu } from "./ui/UserProfileMenu.tsx";
import { PillButton, SplitHeadline } from "./landing/PalletUI.tsx";
import {
  CRAFT_IMAGES,
  HERO_TILES,
  MARQUEE_ITEMS,
  MARQUEE_ITEMS_ALT,
  MEMBERSHIP_PLANS,
  NAV_LINKS,
  SHOWCASE_CARDS,
  STORY_CARDS,
  TRUSTED_CLUSTERS,
  type TileColor,
  type TileIcon,
} from "./landing/landingData.ts";
import "./landing/landing.css";

interface LandingPageProps {
  onNavigate: (path: string) => void;
  products?: Product[];
  artisans?: Artisan[];
  theme: ThemeMode;
  onToggleTheme: () => void;
  selectedRole?: UserRole;
  onSelectRole?: (role: UserRole) => void;
  onLogout?: () => void;
  initialAuthModal?: { mode: "login" | "register"; role?: "seller" | "buyer" | null } | null;
  onAuthModalClosed?: () => void;
}

const TILE_COLOR_CLS: Record<TileColor, string> = {
  zest: "bg-pb-zest text-[#0c1a3d]",
  tangerine: "bg-pb-tangerine text-[#0c1a3d]",
  blush: "bg-pb-blush text-[#0c1a3d]",
  ice: "bg-pb-ice text-pb-ink",
  ink: "landing-hero-tile-ink",
};

const TILE_ICONS: Record<TileIcon, typeof Palette> = {
  palette: Palette,
  brush: Brush,
  sparkle: Sparkle,
  heart: Heart,
};

function ClusterMark({ shape }: { shape: string }) {
  switch (shape) {
    case "circle":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
          <circle cx="12" cy="12" r="9" className="fill-pb-ink" />
          <circle cx="12" cy="12" r="4" className="fill-pb-zest" />
        </svg>
      );
    case "square":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
          <rect x="3" y="3" width="18" height="18" rx="4" className="fill-pb-ink" />
          <rect x="9" y="9" width="6" height="6" rx="1" className="fill-pb-tangerine" />
        </svg>
      );
    case "triangle":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
          <polygon points="12,3 22,20 2,20" className="fill-pb-ink" />
          <circle cx="12" cy="14" r="2.5" className="fill-pb-blush" />
        </svg>
      );
    case "ring":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
          <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="3.5" className="text-pb-ink" />
        </svg>
      );
    case "diamond":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
          <polygon points="12,2 22,12 12,22 2,12" className="fill-pb-ink" />
          <polygon points="12,7 17,12 12,17 7,12" className="fill-pb-zest" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
          <rect x="3" y="5" width="4" height="14" rx="2" className="fill-pb-ink" />
          <rect x="10" y="3" width="4" height="18" rx="2" className="fill-pb-tangerine" />
          <rect x="17" y="7" width="4" height="10" rx="2" className="fill-pb-ink" />
        </svg>
      );
  }
}

export function LandingPage({
  onNavigate,
  products = [],
  artisans = [],
  theme,
  onToggleTheme,
  selectedRole = "guest",
  onSelectRole,
  onLogout,
  initialAuthModal = null,
  onAuthModalClosed,
}: LandingPageProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [activeSection, setActiveSection] = useState("hero");
  const [isScrolled, setIsScrolled] = useState(false);
  const [authModal, setAuthModal] = useState<{
    mode: "login" | "register";
    role?: "seller" | "buyer" | null;
  } | null>(initialAuthModal);

  useEffect(() => {
    if (initialAuthModal) {
      setAuthModal(initialAuthModal);
    }
  }, [initialAuthModal]);

  const openAuthModal = (mode: "login" | "register", role: "seller" | "buyer" | null = null) => {
    setMenuOpen(false);
    setAuthModal({ mode, role });
  };

  const closeAuthModal = () => {
    setAuthModal(null);
    onAuthModalClosed?.();
  };

  const auth = useAuth();
  const effectiveRole: UserRole = auth.isAuthenticated ? auth.role : selectedRole;
  const isAuthenticated = auth.isAuthenticated || effectiveRole === "seller" || effectiveRole === "buyer" || effectiveRole === "admin";
  const isAuthLoading = auth.isLoading;

  const marketPath = (sub: string) =>
    effectiveRole === "seller" || effectiveRole === "admin"
      ? `/marketplace/${sub}`
      : `/buyer/${sub}`;

  const handleExploreMarketplace = () => {
    if (isAuthLoading) return;
    if (isAuthenticated) {
      onNavigate(marketPath("explore"));
      return;
    }
    openAuthModal("login", "buyer");
  };

  const handleStartAsArtisan = () => {
    if (isAuthLoading) return;
    if (isAuthenticated && effectiveRole === "seller") {
      onNavigate("/seller/dashboard");
      return;
    }
    openAuthModal("login", "seller");
  };

  const navRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const heroRef = useRef<HTMLElement>(null);
  const storyRef = useRef<HTMLElement>(null);
  const marketRef = useRef<HTMLElement>(null);
  const memberRef = useRef<HTMLElement>(null);
  const marqueeRef = useRef<HTMLElement>(null);
  const splitRef = useRef<HTMLElement>(null);
  const mpRef = useRef<HTMLElement>(null);
  const showcaseRef = useRef<HTMLElement>(null);
  const gatewayRef = useRef<HTMLElement>(null);
  const trustedRef = useRef<HTMLElement>(null);

  const menuOpenRef = useRef(menuOpen);
  menuOpenRef.current = menuOpen;

  const fallbackArtworks = useMemo(
    () => [
      {
        id: "demo-1",
        title: "Banarasi Kadhwa Silk",
        artist: "Meera Devi · Varanasi",
        price: "₹14,500",
        medium: "Handloom mulberry silk",
        src: CRAFT_IMAGES.silk,
      },
      {
        id: "demo-2",
        title: "Jaipur Blue Pottery Vessel",
        artist: "Ramesh Kumhar · Jaipur",
        price: "₹2,400",
        medium: "Quartz glaze stoneware",
        src: CRAFT_IMAGES.pottery,
      },
      {
        id: "demo-3",
        title: "Bastar Dhokra Lamp",
        artist: "Sukhram Baghel · Bastar",
        price: "₹4,800",
        medium: "Lost-wax cast brass",
        src: CRAFT_IMAGES.brass,
      },
      {
        id: "demo-4",
        title: "Kutch Mirror Shawl",
        artist: "Bhavna Ben · Bhuj",
        price: "₹3,600",
        medium: "Hand-embroidered wool",
        src: CRAFT_IMAGES.shawl,
      },
    ],
    []
  );

  const marketArtworks = useMemo(() => {
    const published = products.filter((p) => p.published);
    if (published.length >= 4) {
      return published.slice(0, 4).map((p, i) => {
        const artisan = artisans.find((a) => a.id === p.artisanId);
        return {
          id: p.id,
          title: p.titleEn,
          artist: artisan ? `${artisan.name} · ${artisan.cluster}` : "Verified Artisan",
          price: `₹${p.price.toLocaleString("en-IN")}`,
          medium: p.materials || p.category,
          src: p.imageUrl || fallbackArtworks[i].src,
        };
      });
    }
    return fallbackArtworks;
  }, [products, artisans, fallbackArtworks]);

  const featuredIndex = 1;
  const featured = marketArtworks[featuredIndex];

  const masterpieceCards = useMemo(() => {
    const published = products.filter((p) => p.published);
    if (published.length >= 5) {
      return published.slice(0, 5).map((p, i) => {
        const artisan = artisans.find((a) => a.id === p.artisanId);
        return {
          title: p.titleEn,
          artist: artisan ? `${artisan.name} · ${artisan.cluster}` : "Verified Cluster",
          src: p.imageUrl || Object.values(CRAFT_IMAGES)[i % 6],
        };
      });
    }
    return [
      { title: "Kutch Mirror Shawl", artist: "Bhavna Ben · Bhuj", src: CRAFT_IMAGES.shawl },
      { title: "Jaipur Blue Pottery", artist: "Ramesh Kumhar · Jaipur", src: CRAFT_IMAGES.pottery },
      { title: "Banarasi Kadhwa Silk", artist: "Meera Devi · Varanasi", src: CRAFT_IMAGES.silk },
      { title: "Bastar Dhokra Brass", artist: "Sukhram Baghel · Bastar", src: CRAFT_IMAGES.brass },
      { title: "Mysuru Rosewood Inlay", artist: "Nagaraj Rao · Mysuru", src: CRAFT_IMAGES.wood },
    ];
  }, [products, artisans]);

  // Lenis smooth scroll + ScrollTrigger sync
  useEffect(() => {
    if (window.matchMedia(MEDIA.reduce).matches) return;
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true, touchMultiplier: 1.5 });
    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      lenisRef.current = null;
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  // Escape closes mobile menu
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // Always-visible navbar entrance + scroll tracking (active section & progress)
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;

    const sectionIds = NAV_LINKS.map((link) => link.href.slice(1));
    let lastActive = "hero";
    let lastScrolled = false;

    const updateScrollState = () => {
      const scrollY = window.scrollY;
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const progress = Math.min(Math.max(scrollY / maxScroll, 0), 1);

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`;
      }

      const scrolled = scrollY > 24;
      if (scrolled !== lastScrolled) {
        lastScrolled = scrolled;
        setIsScrolled(scrolled);
      }

      const anchorY = Math.min(window.innerHeight * 0.35, 260);
      let current = "hero";
      for (const id of sectionIds) {
        const sec = document.getElementById(id);
        if (!sec) continue;
        const rect = sec.getBoundingClientRect();
        if (rect.top <= anchorY) {
          current = id;
        }
      }

      if (current !== lastActive) {
        lastActive = current;
        setActiveSection(current);
      }
    };

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add(`not all and ${MEDIA.reduce}`, () => {
        gsap.from(el, { yPercent: -100, duration: 0.9, ease: "expo.out", delay: 0.1 });
      });

      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: updateScrollState,
      });
    }, el);

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);

    return () => {
      window.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
      ctx.revert();
    };
  }, []);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    const id = href.slice(1);
    const target = document.getElementById(id);
    if (!target) return;

    e.preventDefault();
    setActiveSection(id);
    setMenuOpen(false);

    // Pinned sections (#marketplace) and #hero align cleanly at top 0
    const offset = id === "hero" || id === "marketplace" ? 0 : -64;

    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset, duration: 1 });
    } else {
      const top = Math.max(target.getBoundingClientRect().top + window.scrollY + offset, 0);
      window.scrollTo({ top, behavior: "smooth" });
    }
  };

  // Hero animations
  useEffect(() => {
    const section = heroRef.current;
    if (!section) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add({ desktop: MEDIA.desktop, reduce: MEDIA.reduce }, (context) => {
        const { desktop, reduce } = context.conditions as { desktop: boolean; reduce: boolean };
        if (reduce) return;

        const tiles = Array.from(section.querySelectorAll<HTMLElement>("[data-tile]")).filter(
          (t) => t.offsetParent !== null
        );

        gsap.from(
          tiles.map((t) => t.querySelector("[data-pop]")),
          {
            scale: 0,
            opacity: 0,
            duration: 1.3,
            ease: "expo.out",
            stagger: { each: 0.035, from: "random" },
            delay: 0.25,
          }
        );

        tiles.forEach((tile) => {
          const float = tile.querySelector("[data-float]");
          gsap.to(float, {
            y: gsap.utils.random(-16, 16),
            x: gsap.utils.random(-8, 8),
            rotation: gsap.utils.random(-6, 6),
            duration: gsap.utils.random(3, 6),
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
            delay: gsap.utils.random(0, 1.5),
          });

          const depth = Number(tile.dataset.depth);
          const deep = depth === 3;
          gsap.to(tile, {
            y: -depth * (desktop ? 120 : 50),
            scale: deep ? 0.55 : 1,
            opacity: deep ? 0 : 1,
            ease: "none",
            scrollTrigger: { trigger: section, start: "top top", end: "bottom top", scrub: MOTION.scrub },
          });
        });

        gsap.from("[data-hero-fade]", {
          y: 24,
          opacity: 0,
          duration: 1.1,
          ease: "power3.out",
          stagger: 0.1,
          delay: 0.85,
        });

        gsap.to("[data-hero-content]", {
          y: desktop ? 140 : 60,
          opacity: 0.2,
          ease: "none",
          scrollTrigger: { trigger: section, start: "top top", end: "bottom top", scrub: MOTION.scrub },
        });
      });
    }, section);
    return () => ctx.revert();
  }, []);

  // Story section animations
  useEffect(() => {
    const section = storyRef.current;
    if (!section) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add({ desktop: MEDIA.desktop, reduce: MEDIA.reduce }, (context) => {
        const { desktop, reduce } = context.conditions as { desktop: boolean; reduce: boolean };
        if (reduce) return;
        const grid = section.querySelector("[data-story-grid]");
        const cards = gsap.utils.toArray<HTMLElement>(section.querySelectorAll("[data-story-card]"));

        const fromVars = (i: number) => {
          const side = i % 2 === 0 ? -1 : 1;
          return { x: side * (desktop ? 200 : 70), rotation: side * 9, scale: 0.84, opacity: 0 };
        };

        if (desktop) {
          const tl = gsap.timeline({
            scrollTrigger: { trigger: grid, start: "top 92%", end: "top 30%", scrub: MOTION.scrub },
          });
          cards.forEach((card, i) => tl.from(card, { ...fromVars(i), ease: "power3.out", duration: 1 }, i * 0.18));
        } else {
          cards.forEach((card, i) =>
            gsap.from(card, {
              ...fromVars(i),
              ease: "power3.out",
              scrollTrigger: { trigger: card, start: "top 95%", end: "top 55%", scrub: MOTION.scrub },
            })
          );
        }
      });
    }, section);
    return () => ctx.revert();
  }, []);

  // Marketplace pinned reveal
  useEffect(() => {
    const section = marketRef.current;
    if (!section) return;
    const RADIUS = 28;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add({ desktop: MEDIA.desktop, reduce: MEDIA.reduce }, (context) => {
        const { desktop, reduce } = context.conditions as { desktop: boolean; reduce: boolean };
        if (reduce) return;

        const stage = section.querySelector<HTMLElement>("[data-stage]");
        const cards = Array.from(section.querySelectorAll<HTMLElement>("[data-market-card]"));
        const origin = cards[featuredIndex];
        const feature = section.querySelector<HTMLElement>("[data-feature]");
        const featureImg = section.querySelector<HTMLElement>("[data-feature-img]");
        const info = section.querySelectorAll("[data-feature-info] > *");
        if (!stage || !origin || !feature || !featureImg) return;

        const box = () => ({
          t: origin.offsetTop,
          l: origin.offsetLeft,
          w: origin.offsetWidth,
          h: origin.offsetHeight,
          W: stage.offsetWidth,
          H: stage.offsetHeight,
        });
        const startClip = () => {
          const b = box();
          return `inset(${b.t}px ${b.W - b.l - b.w}px ${b.H - b.t - b.h}px ${b.l}px round ${RADIUS}px)`;
        };

        const tl = gsap.timeline({
          defaults: { ease: "power3.inOut" },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${window.innerHeight * (desktop ? 1.6 : 1.1)}`,
            pin: true,
            anticipatePin: 1,
            scrub: MOTION.scrub,
            invalidateOnRefresh: true,
          },
        });

        tl.fromTo(feature, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06, ease: "none" }, 0)
          .fromTo(
            feature,
            { clipPath: startClip },
            { clipPath: `inset(0px 0px 0px 0px round ${RADIUS}px)`, duration: 1 },
            0.04
          )
          .fromTo(
            featureImg,
            {
              x: () => {
                const b = box();
                return b.l + b.w / 2 - b.W / 2;
              },
              y: () => {
                const b = box();
                return b.t + b.h / 2 - b.H / 2;
              },
              scale: () => {
                const b = box();
                return Math.max(b.w / b.W, b.h / b.H);
              },
            },
            { x: 0, y: 0, scale: 1, duration: 1 },
            0.04
          );

        cards.forEach((card, i) => {
          if (i === featuredIndex) return;
          const dir = i < featuredIndex ? -1 : 1;
          tl.to(
            card,
            { x: dir * (desktop ? 160 : 60), y: 40, scale: 0.88, opacity: 0, duration: 0.6, ease: "power2.in" },
            0.02 + Math.abs(i - featuredIndex) * 0.04
          );
        });

        tl.fromTo(
          info,
          { y: 30, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.3, stagger: 0.06, ease: "power3.out" },
          0.86
        );
      });
    }, section);
    return () => ctx.revert();
  }, [featuredIndex]);

  // Membership fan cards
  useEffect(() => {
    const section = memberRef.current;
    if (!section) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add({ desktop: MEDIA.desktop, reduce: MEDIA.reduce }, (context) => {
        const { desktop, reduce } = context.conditions as { desktop: boolean; reduce: boolean };
        if (reduce) return;
        const cards = gsap.utils.toArray<HTMLElement>(section.querySelectorAll("[data-plan]"));

        if (desktop) {
          const tl = gsap.timeline({
            scrollTrigger: { trigger: "[data-plans]", start: "top 85%", end: "top 25%", scrub: MOTION.scrub },
          });
          cards.forEach((card, i) => {
            const offset = (1 - i) * 100;
            tl.from(card, { xPercent: offset, y: 120, rotation: 0, opacity: 0.4, scale: 0.9, ease: "power3.out" }, 0);
          });
        } else {
          cards.forEach((card) =>
            gsap.from(card, {
              y: 80,
              rotation: 0,
              opacity: 0,
              ease: "power3.out",
              scrollTrigger: { trigger: card, start: "top 95%", end: "top 60%", scrub: MOTION.scrub },
            })
          );
        }
      });
    }, section);
    return () => ctx.revert();
  }, []);

  // Marquee velocity boost
  useEffect(() => {
    const section = marqueeRef.current;
    if (!section) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add(`not all and ${MEDIA.reduce}`, () => {
        const make = (key: string, dir: 1 | -1) => {
          const track = section.querySelector(`[data-track="${key}"]`);
          return gsap.fromTo(
            track,
            { xPercent: dir === 1 ? 0 : -50 },
            { xPercent: dir === 1 ? -50 : 0, duration: 28, ease: "none", repeat: -1 }
          );
        };
        const a = make("a", 1);
        const b = make("b", -1);

        const st = ScrollTrigger.create({
          trigger: section,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => {
            const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 400, 4);
            gsap.to([a, b], { timeScale: boost, duration: 0.2, overwrite: true });
            gsap.to([a, b], { timeScale: 1, duration: 1.2, delay: 0.2, ease: "power2.out", overwrite: false });
          },
        });
        return () => st.kill();
      });
    }, section);
    return () => ctx.revert();
  }, []);

  // Community split
  useEffect(() => {
    const section = splitRef.current;
    if (!section) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add({ desktop: MEDIA.desktop, reduce: MEDIA.reduce }, (context) => {
        const { desktop, reduce } = context.conditions as { desktop: boolean; reduce: boolean };
        if (reduce) return;
        const panels = section.querySelectorAll<HTMLElement>("[data-split-panel]");
        panels.forEach((panel, i) => {
          gsap.from(panel, {
            x: desktop ? (i === 0 ? -120 : 120) : 0,
            y: desktop ? 0 : 60,
            opacity: 0,
            ease: "power3.out",
            scrollTrigger: { trigger: section, start: "top 85%", end: "top 35%", scrub: MOTION.scrub },
          });
        });
        gsap.fromTo(
          "[data-split-img]",
          { scale: 1.2 },
          { scale: 1, ease: "none", scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: MOTION.scrub } }
        );
        gsap.from("[data-chip]", {
          y: 20,
          opacity: 0,
          stagger: 0.1,
          duration: 0.8,
          ease: "back.out(2)",
          scrollTrigger: { trigger: section, start: "top 60%", toggleActions: "play none none reverse" },
        });
      });
    }, section);
    return () => ctx.revert();
  }, []);

  // Masterpiece horizontal gallery
  useEffect(() => {
    const section = mpRef.current;
    if (!section) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add({ desktop: MEDIA.desktop, reduce: MEDIA.reduce }, (context) => {
        const { desktop, reduce } = context.conditions as { desktop: boolean; reduce: boolean };
        if (reduce) return;
        const track = section.querySelector<HTMLElement>("[data-mp-track]");
        const cards = gsap.utils.toArray<HTMLElement>(section.querySelectorAll("[data-mp-card]"));
        if (!track) return;

        if (desktop) {
          const distance = () => track.scrollWidth - window.innerWidth + 80;
          const tween = gsap.to(track, {
            x: () => -distance(),
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "top top",
              end: () => `+=${distance()}`,
              pin: true,
              scrub: MOTION.scrub,
              invalidateOnRefresh: true,
            },
          });
          cards.forEach((card, i) => {
            gsap.fromTo(
              card,
              { rotation: i % 2 ? 6 : -6, scale: 0.86 },
              {
                rotation: 0,
                scale: 1,
                ease: "sine.inOut",
                scrollTrigger: {
                  trigger: card,
                  containerAnimation: tween,
                  start: "left 95%",
                  end: "center 55%",
                  scrub: true,
                },
              }
            );
          });
        } else {
          cards.forEach((card, i) =>
            gsap.from(card, {
              rotation: i % 2 ? 5 : -5,
              y: 60,
              opacity: 0,
              ease: "power3.out",
              scrollTrigger: { trigger: card, start: "top 95%", end: "top 60%", scrub: MOTION.scrub },
            })
          );
        }
      });
    }, section);
    return () => ctx.revert();
  }, []);

  // Showcase scatter + pointer parallax
  useEffect(() => {
    const section = showcaseRef.current;
    if (!section) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add(
        { desktop: MEDIA.desktop, reduce: MEDIA.reduce, finePointer: MEDIA.finePointer },
        (context) => {
          const { desktop, reduce, finePointer } = context.conditions as {
            desktop: boolean;
            reduce: boolean;
            finePointer: boolean;
          };
          if (reduce) return;
          const cards = gsap.utils.toArray<HTMLElement>(section.querySelectorAll("[data-sc-card]"));

          const tl = gsap.timeline({
            scrollTrigger: { trigger: section, start: "top 80%", end: "center 50%", scrub: MOTION.scrub },
          });
          cards.forEach((card) => {
            tl.from(card, { left: "50%", top: "50%", rotation: 0, scale: 0.4, opacity: 0, ease: "power3.out" }, 0);
          });

          if (!desktop || !finePointer) return;
          const movers = cards.map((card) => {
            const depth = Number(card.dataset.depth);
            return {
              x: gsap.quickTo(card.querySelector("[data-sc-inner]"), "x", { duration: 0.8, ease: "power3.out" }),
              y: gsap.quickTo(card.querySelector("[data-sc-inner]"), "y", { duration: 0.8, ease: "power3.out" }),
              depth,
            };
          });
          const onMove = (e: PointerEvent) => {
            const r = section.getBoundingClientRect();
            const nx = (e.clientX - r.left) / r.width - 0.5;
            const ny = (e.clientY - r.top) / r.height - 0.5;
            movers.forEach((m) => {
              m.x(nx * 60 * m.depth);
              m.y(ny * 60 * m.depth);
            });
          };
          section.addEventListener("pointermove", onMove);
          return () => section.removeEventListener("pointermove", onMove);
        }
      );
    }, section);
    return () => ctx.revert();
  }, []);

  // Gateway clip-path reveal
  useEffect(() => {
    const section = gatewayRef.current;
    if (!section) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add(`not all and ${MEDIA.reduce}`, () => {
        gsap.fromTo(
          "[data-gw-frame]",
          { clipPath: "inset(18% 22% 18% 22% round 2.75rem)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 2.75rem)",
            ease: "power2.out",
            scrollTrigger: { trigger: section, start: "top 85%", end: "top 20%", scrub: MOTION.scrub },
          }
        );
        gsap.fromTo(
          "[data-gw-img]",
          { scale: 1.35 },
          { scale: 1, ease: "none", scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: MOTION.scrub } }
        );
      });
    }, section);
    return () => ctx.revert();
  }, []);

  // Trusted logos reveal
  useEffect(() => {
    const section = trustedRef.current;
    if (!section) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add(`not all and ${MEDIA.reduce}`, () => {
        gsap.from("[data-logo]", {
          y: 28,
          opacity: 0,
          duration: 0.9,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: { trigger: section, start: "top 85%", toggleActions: "play none none reverse" },
        });
      });
    }, section);
    return () => ctx.revert();
  }, []);

  const archiveThumbs = [
    CRAFT_IMAGES.silk,
    CRAFT_IMAGES.pottery,
    CRAFT_IMAGES.brass,
    CRAFT_IMAGES.shawl,
    CRAFT_IMAGES.terracotta,
    CRAFT_IMAGES.wood,
  ];

  return (
    <div className="pallet-bg landing-root min-h-screen text-pb-ink">
      <a
        href="#main"
        className="sr-only z-[60] rounded-full bg-pb-ink px-4 py-2 text-pb-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      {/* Full-length edge-to-edge sticky Navbar */}
      <header ref={navRef} className="fixed inset-x-0 top-0 z-50 w-full">
        <div className="flex w-full flex-col">
          <nav
            aria-label="Primary"
            className={`pallet-glass relative flex w-full items-center justify-between gap-3 border-x-0 border-t-0 px-3 py-1.5 transition-shadow duration-300 md:px-5 ${
              isScrolled ? "shadow-float" : "shadow-card"
            }`}
          >
            <a
              href="#hero"
              onClick={(e) => handleNavClick(e, "#hero")}
              aria-label="KalaSetu home"
              className="inline-flex items-center gap-1.5 rounded-full py-0.5 pr-1"
            >
              <BrandMark className="size-7" />
              <span className="text-base font-bold tracking-tight text-pb-ink">KalaSetu</span>
            </a>

            <ul className="hidden items-center gap-0.5 md:flex">
              {NAV_LINKS.map((link) => {
                const isActive = activeSection === link.href.slice(1);
                return (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={(e) => handleNavClick(e, link.href)}
                      aria-current={isActive ? "location" : undefined}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? "landing-nav-active"
                          : "text-pb-ink-muted hover:bg-pb-paper hover:text-pb-ink"
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="size-1.5 rounded-full bg-pb-zest"
                        />
                      )}
                      {link.label}
                    </a>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center gap-1.5">
              <ThemeToggle theme={theme} onToggle={onToggleTheme} className="!size-8" />
              {isAuthLoading ? (
                <div
                  aria-label="Loading account"
                  className="h-8 w-24 animate-pulse rounded-full bg-pb-mist border border-pb-border"
                />
              ) : isAuthenticated ? (
                <UserProfileMenu
                  user={auth.user}
                  role={effectiveRole}
                  onNavigate={onNavigate}
                  onLogout={() => (onLogout ? onLogout() : void auth.logout())}
                />
              ) : (
                <>
                  <PillButton
                    variant="glass"
                    size="sm"
                    className="hidden sm:inline-flex !py-1 !pl-3.5 !pr-1 !text-xs"
                    onClick={() => openAuthModal("login", null)}
                  >
                    Log in
                  </PillButton>
                  <PillButton
                    variant="ink"
                    size="sm"
                    className="hidden sm:inline-flex !py-1 !pl-3.5 !pr-1 !text-xs"
                    onClick={() => openAuthModal("register", null)}
                  >
                    Sign up
                  </PillButton>
                </>
              )}
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                onClick={() => setMenuOpen((o) => !o)}
                className="landing-mobile-trigger grid size-8 place-items-center rounded-full md:hidden cursor-pointer"
              >
                {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
              </button>
            </div>

            {/* Scroll progress track */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-pb-border/40"
            >
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left bg-gradient-to-r from-pb-zest via-pb-tangerine to-pb-blush will-change-transform"
                style={{ transform: "scaleX(0)" }}
              />
            </div>
          </nav>

          {menuOpen && (
            <div
              id="mobile-menu"
              className="pallet-glass mx-3 mt-2 rounded-3xl p-3 shadow-float md:hidden"
            >
              <ul className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => {
                  const isActive = activeSection === link.href.slice(1);
                  return (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        onClick={(e) => handleNavClick(e, link.href)}
                        aria-current={isActive ? "location" : undefined}
                        className={`flex items-center justify-between rounded-2xl px-4 py-3 text-lg font-semibold transition-colors ${
                          isActive
                            ? "landing-nav-active"
                            : "text-pb-ink hover:bg-pb-paper"
                        }`}
                      >
                        <span>{link.label}</span>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="size-2 rounded-full bg-pb-zest"
                          />
                        )}
                      </a>
                    </li>
                  );
                })}
              </ul>
              {isAuthenticated ? (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <PillButton
                    variant="zest"
                    className="w-full justify-between"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate(
                        selectedRole === "buyer"
                          ? "/buyer/dashboard"
                          : selectedRole === "admin"
                            ? "/admin"
                            : "/seller/dashboard"
                      );
                    }}
                  >
                    {selectedRole === "buyer" ? "Marketplace" : "Workspace"}
                  </PillButton>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout?.();
                    }}
                    className="h-11 w-full rounded-full border border-pb-border bg-pb-paper text-sm font-semibold text-pb-ink hover:bg-pb-mist cursor-pointer"
                  >
                    Log out
                  </button>
                </div>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <PillButton
                    variant="glass"
                    className="w-full justify-between"
                    onClick={() => openAuthModal("login", null)}
                  >
                    Log in
                  </PillButton>
                  <PillButton
                    variant="zest"
                    className="w-full justify-between"
                    onClick={() => openAuthModal("register", null)}
                  >
                    Sign up
                  </PillButton>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      <main id="main" className="overflow-x-clip">
        {/* Hero */}
        <section
          ref={heroRef}
          id="hero"
          aria-labelledby="hero-title"
          className="relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden px-5 pb-12 pt-20 [--u:clamp(1.8rem,3.5vw,3.9rem)]"
        >
          <div aria-hidden="true" className="absolute inset-0 -z-10">
            {HERO_TILES.map((tile, i) => {
              const Icon = tile.icon ? TILE_ICONS[tile.icon] : null;
              return (
                <div
                  key={i}
                  data-tile
                  data-depth={tile.depth}
                  className={`absolute will-change-transform ${!tile.mobile ? "hidden md:block" : ""}`}
                  style={{
                    left: `${tile.x}%`,
                    top: `${tile.y}%`,
                    width: `calc(var(--u) * ${tile.w})`,
                    height: `calc(var(--u) * ${tile.h})`,
                  }}
                >
                  <div data-float className="size-full">
                    <div
                      data-pop
                      className={`relative grid size-full place-items-center overflow-hidden rounded-2xl shadow-card md:rounded-[1.4rem] ${
                        tile.color ? TILE_COLOR_CLS[tile.color] : ""
                      }`}
                    >
                      {tile.src && (
                        <img
                          src={tile.src}
                          alt=""
                          className="size-full object-cover"
                        />
                      )}
                      {Icon && <Icon className="size-[45%] max-h-7 max-w-7" strokeWidth={2.2} />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div data-hero-content className="relative z-10 flex max-w-5xl flex-col items-center gap-5 text-center">
            <SplitHeadline
              as="h1"
              id="hero-title"
              lines={["You will find", "your craft among us"]}
              playOnLoad
              delay={0.3}
              className="text-[clamp(2.85rem,8.4vw,7.75rem)]"
            />
            <p
              data-hero-fade
              className="max-w-xl text-pretty text-base leading-relaxed text-pb-ink-muted md:text-lg"
            >
              Show your craft, list it with voice-first AI Studio, and connect directly with verified buyers — all in your own language.
            </p>
            <div data-hero-fade className="flex flex-wrap items-center justify-center gap-3">
              <PillButton variant="zest" onClick={handleStartAsArtisan}>
                Start as Artisan
              </PillButton>
              <PillButton variant="glass" onClick={handleExploreMarketplace}>
                Explore Marketplace
              </PillButton>
            </div>
          </div>
        </section>

        {/* Story Section */}
        <section ref={storyRef} id="story" aria-labelledby="story-title" className="px-5 py-24 md:px-10 md:py-36">
          <div className="mx-auto flex max-w-7xl flex-col gap-14">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <SplitHeadline
                id="story-title"
                lines={["Every piece of craft", "tells a story"]}
                className="text-[clamp(2.5rem,6.5vw,6rem)]"
              />
              <p className="max-w-sm text-pretty leading-relaxed text-pb-ink-muted lg:pb-3">
                Behind every weave, vessel, and brass cast is a cluster and a lineage. KalaSetu gives that story room to thrive.
              </p>
            </div>

            <div data-story-grid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STORY_CARDS.map((card) => (
                <article
                  key={card.title}
                  data-story-card
                  className="flex flex-col gap-5 rounded-[1.75rem] bg-pb-mist p-3 shadow-card will-change-transform border border-pb-border"
                >
                  <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem]">
                    <img src={card.src} alt={card.alt} className="size-full object-cover" />
                    <span className="absolute left-3 top-3 rounded-full bg-pb-blush px-3 py-1 text-xs font-semibold text-[#0c1a3d]">
                      {card.tag}
                    </span>
                  </div>
                  <div className="flex flex-col gap-2 px-2 pb-3">
                    <h3 className="text-xl font-bold tracking-tight text-pb-ink">{card.title}</h3>
                    <p className="text-sm leading-relaxed text-pb-ink-muted">{card.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Marketplace Scroll-Pinned Featured Drop */}
        <section
          ref={marketRef}
          id="marketplace"
          aria-labelledby="market-title"
          className="relative flex min-h-[100svh] flex-col justify-center gap-8 bg-pb-paper px-5 py-20 md:px-10"
        >
          <div className="mx-auto flex w-full max-w-7xl flex-col justify-between gap-4 md:flex-row md:items-end">
            <SplitHeadline
              id="market-title"
              lines={["Marketplace for", "Handmade Craft"]}
              className="text-[clamp(2.5rem,6.5vw,6rem)]"
            />
            <p className="max-w-xs text-pretty text-sm leading-relaxed text-pb-ink-muted md:pb-3">
              Keep scrolling to open this week’s featured artisan drop.
            </p>
          </div>

          <div data-stage className="relative mx-auto h-[min(62svh,640px)] w-full max-w-7xl">
            <ul className="grid h-full grid-cols-2 gap-3 md:flex md:items-center md:gap-5">
              {marketArtworks.map((art) => (
                <li
                  key={art.id}
                  data-market-card
                  onClick={() => onNavigate(marketPath("explore"))}
                  className="relative overflow-hidden rounded-[1.75rem] shadow-card will-change-transform md:h-[78%] md:flex-1 cursor-pointer"
                >
                  <img
                    src={art.src}
                    alt={`${art.title} by ${art.artist}`}
                    className="size-full object-cover"
                  />
                  <div className="landing-scrim-strong absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0c1a3d]/85 via-[#0c1a3d]/35 to-transparent p-4 text-white">
                    <p className="text-xs font-medium text-white/85">{art.artist}</p>
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate font-semibold text-white">{art.title}</p>
                      <span className="text-sm font-bold text-pb-zest">{art.price}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div
              data-feature
              className="invisible absolute inset-0 overflow-hidden rounded-[1.75rem] shadow-float"
            >
              <img
                data-feature-img
                src={featured.src}
                alt={`${featured.title} by ${featured.artist}`}
                className="size-full object-cover will-change-transform"
              />
              <div
                aria-hidden="true"
                className="landing-scrim-strong absolute inset-0 bg-gradient-to-t from-[#0c1a3d]/90 via-[#0c1a3d]/25 to-transparent"
              />
              <div
                data-feature-info
                className="absolute inset-x-0 bottom-0 flex flex-col justify-between gap-5 p-6 text-white md:flex-row md:items-end md:p-10"
              >
                <div className="flex flex-col gap-2">
                  <span className="w-fit rounded-full bg-pb-zest px-3 py-1 text-xs font-semibold text-[#0c1a3d]">
                    Featured cluster drop · {featured.price}
                  </span>
                  <h3 className="display-pb text-[clamp(2rem,4.5vw,3.75rem)] text-white">{featured.title}</h3>
                  <p className="text-sm text-white/85">
                    {featured.artist} — {featured.medium}
                  </p>
                </div>
                <PillButton
                  variant="zest"
                  onClick={() => onNavigate(marketPath("explore"))}
                >
                  Explore &amp; Source
                </PillButton>
              </div>
            </div>
          </div>
        </section>

        {/* Membership / Role Plans */}
        <section
          ref={memberRef}
          id="membership"
          aria-labelledby="membership-title"
          className="overflow-hidden px-5 py-24 md:px-10 md:py-36"
        >
          <div className="mx-auto flex max-w-7xl flex-col items-center gap-16 text-center">
            <div className="flex flex-col items-center gap-5">
              <SplitHeadline
                id="membership-title"
                lines={["Pick the mode", "that fits your craft"]}
                className="text-[clamp(2.5rem,6vw,5.5rem)]"
              />
              <p className="max-w-lg text-pretty leading-relaxed text-pb-ink-muted">
                Whether you are weaving in Varanasi or sourcing for a boutique in Mumbai, KalaSetu gives you dedicated tools.
              </p>
            </div>

            <ul data-plans className="grid w-full max-w-6xl gap-6 lg:grid-cols-3 lg:gap-4">
              {MEMBERSHIP_PLANS.map((plan) => (
                <li
                  key={plan.name}
                  data-plan
                  style={{ rotate: `${plan.tilt}deg` }}
                  className={`relative flex flex-col gap-6 rounded-[2.75rem] p-7 text-left shadow-float will-change-transform max-lg:!rotate-0 md:p-9 border ${
                    plan.popular
                      ? "landing-plan-popular z-10 lg:-translate-y-6"
                      : "border-pb-border bg-pb-paper text-pb-ink"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-2xl font-bold tracking-tight">{plan.name}</h3>
                    {plan.popular && (
                      <span className="rounded-full bg-pb-zest px-3 py-1 text-xs font-semibold text-[#0c1a3d]">
                        Most popular
                      </span>
                    )}
                  </div>
                  <p className="flex items-end gap-1.5">
                    <span className="display-pb text-5xl md:text-6xl">{plan.price}</span>
                    <span
                      className={`pb-1.5 text-sm ${
                        plan.popular ? "landing-plan-popular-muted" : "text-pb-ink-muted"
                      }`}
                    >
                      {plan.unit}
                    </span>
                  </p>
                  <p
                    className={`text-sm leading-relaxed ${
                      plan.popular ? "landing-plan-popular-muted" : "text-pb-ink-muted"
                    }`}
                  >
                    {plan.blurb}
                  </p>
                  <ul className="flex flex-col gap-3">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-3 text-sm">
                        <span
                          aria-hidden="true"
                          className={`grid size-6 shrink-0 place-items-center rounded-full ${
                            plan.popular
                              ? "bg-pb-zest text-[#0c1a3d]"
                              : "landing-plan-standard-check"
                          }`}
                        >
                          <Check className="size-3.5" strokeWidth={3} />
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <PillButton
                    variant={plan.popular ? "zest" : "ink"}
                    className="mt-auto w-full justify-between"
                    onClick={() =>
                      onNavigate(plan.route === "/buyer/explore" ? marketPath("explore") : plan.route)
                    }
                  >
                    {plan.cta}
                  </PillButton>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Marquee */}
        <section ref={marqueeRef} aria-label="What you can do on KalaSetu" className="flex flex-col overflow-hidden py-10">
          <div className="flex overflow-hidden py-4 md:py-6 -rotate-2 bg-pb-zest text-[#0c1a3d]">
            <div data-track="a" className="flex w-max will-change-transform">
              {[false, true].map((hidden, idx) => (
                <ul
                  key={idx}
                  aria-hidden={hidden || undefined}
                  className="flex shrink-0 items-center gap-8 pr-8 md:gap-12 md:pr-12"
                >
                  {MARQUEE_ITEMS.map((item) => (
                    <li key={item} className="flex items-center gap-8 md:gap-12">
                      <span className="display-pb whitespace-nowrap text-[clamp(2.25rem,6vw,5.5rem)]">{item}</span>
                      <Sparkle aria-hidden="true" className="size-7 shrink-0 md:size-10" strokeWidth={2.4} />
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>

          <div className="landing-marquee-dark flex overflow-hidden py-4 md:py-6 rotate-1">
            <div data-track="b" className="flex w-max will-change-transform">
              {[false, true].map((hidden, idx) => (
                <ul
                  key={idx}
                  aria-hidden={hidden || undefined}
                  className="flex shrink-0 items-center gap-8 pr-8 md:gap-12 md:pr-12"
                >
                  {MARQUEE_ITEMS_ALT.map((item) => (
                    <li key={item} className="flex items-center gap-8 md:gap-12">
                      <span className="display-pb whitespace-nowrap text-[clamp(2.25rem,6vw,5.5rem)]">{item}</span>
                      <Sparkle aria-hidden="true" className="size-7 shrink-0 md:size-10" strokeWidth={2.4} />
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </section>

        {/* Community Split */}
        <section ref={splitRef} id="community" aria-label="Community and archive" className="overflow-hidden px-5 py-24 md:px-10 md:py-32">
          <div className="mx-auto grid max-w-7xl gap-5 lg:grid-cols-2">
            <article
              data-split-panel
              className="relative flex min-h-[520px] flex-col justify-end overflow-hidden rounded-[2.75rem] p-6 text-white shadow-float md:min-h-[620px] md:p-10"
            >
              <div data-split-img className="absolute inset-0 -z-10">
                <img src={CRAFT_IMAGES.silk} alt="Handloom artisan studio" className="size-full object-cover" />
              </div>
              <div
                aria-hidden="true"
                className="landing-scrim-strong absolute inset-0 -z-10 bg-gradient-to-t from-[#0c1a3d]/90 via-[#0c1a3d]/30 to-transparent"
              />
              <ul className="absolute left-6 top-6 flex flex-wrap gap-2 md:left-10 md:top-10">
                {["Handloom", "Pottery & Brass", "2.4k artisans online"].map((chip, i) => (
                  <li
                    key={chip}
                    data-chip
                    className={
                      i === 2
                        ? "rounded-full bg-pb-zest px-4 py-2 text-sm font-semibold text-[#0c1a3d]"
                        : "pallet-glass landing-chip-glass rounded-full px-4 py-2 text-sm font-semibold text-pb-ink"
                    }
                  >
                    {chip}
                  </li>
                ))}
              </ul>
              <h3 className="display-pb text-[clamp(2.25rem,4.5vw,4rem)] text-white">Meet verified clusters</h3>
              <p className="mt-3 max-w-sm leading-relaxed text-white/90">
                Direct sourcing circles, regional language voice support, and verified craft provenance across 40+ Indian clusters.
              </p>
            </article>

            <article
              data-split-panel
              className="flex min-h-[520px] flex-col justify-between gap-8 rounded-[2.75rem] bg-pb-tangerine p-6 text-[#0c1a3d] shadow-float md:min-h-[620px] md:p-10"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="landing-archive-badge rounded-full px-4 py-2 text-sm font-semibold">
                  1,284 new crafts this week
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate(marketPath("explore"))}
                  aria-label="Browse the archive"
                  className="grid size-14 shrink-0 place-items-center rounded-full bg-[#0c1a3d] text-white transition-transform duration-300 hover:rotate-45 hover:scale-105 cursor-pointer"
                >
                  <ArrowUpRight className="size-6" />
                </button>
              </div>
              <ul aria-hidden="true" className="grid grid-cols-3 gap-3">
                {archiveThumbs.map((src, i) => (
                  <li key={i} className="relative aspect-square overflow-hidden rounded-2xl border-2 border-white/80 shadow-card">
                    <img src={src} alt="" className="size-full object-cover" />
                  </li>
                ))}
              </ul>
              <div>
                <h3 className="display-pb text-[clamp(2.25rem,4.5vw,4rem)] text-[#0c1a3d]">Archive of living crafts</h3>
                <p className="mt-3 max-w-sm leading-relaxed text-[#0c1a3d]/85">
                  Thousands of authentic handmade pieces searchable by craft form, cluster, MOQ, and fair price.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* Masterpiece Horizontal Gallery */}
        <section
          ref={mpRef}
          aria-labelledby="mp-title"
          className="landing-gallery-dark relative flex min-h-[100svh] flex-col justify-center gap-12 overflow-hidden py-24"
        >
          <div className="mx-auto flex w-full max-w-7xl flex-col justify-between gap-5 px-5 md:px-10 lg:flex-row lg:items-end">
            <SplitHeadline
              id="mp-title"
              lines={["A place to display", "your masterpiece"]}
              className="text-[clamp(2.5rem,6vw,5.5rem)]"
            />
            <p className="landing-gallery-muted max-w-xs text-pretty leading-relaxed lg:pb-3">
              Curate your artisan catalog like an exhibition. Each craft gets AI studio lighting and fair pricing.
            </p>
          </div>

          <ul
            data-mp-track
            className="flex flex-col gap-6 px-5 will-change-transform md:px-10 lg:w-max lg:flex-row lg:items-center lg:gap-8 lg:pl-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))]"
          >
            {masterpieceCards.map((card, i) => (
              <li
                key={`${card.title}-${i}`}
                data-mp-card
                onClick={() => onNavigate(marketPath("explore"))}
                className="landing-gallery-card flex w-full flex-col gap-4 rounded-[1.75rem] p-3 shadow-float will-change-transform lg:w-[min(30rem,38vw)] cursor-pointer"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem]">
                  <img src={card.src} alt={`${card.title} by ${card.artist}`} className="size-full object-cover" />
                </div>
                <div className="flex items-center justify-between gap-3 px-2 pb-2">
                  <div>
                    <h3 className="text-lg font-bold tracking-tight">{card.title}</h3>
                    <p className="landing-gallery-card-sub text-sm">{card.artist}</p>
                  </div>
                  <span className="landing-gallery-index rounded-full px-3 py-1 text-xs font-semibold">
                    0{i + 1}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Showcase Radial Scatter */}
        <section
          ref={showcaseRef}
          id="showcase"
          aria-labelledby="showcase-title"
          className="relative flex min-h-[110svh] items-center justify-center overflow-hidden px-5 py-28"
        >
          <ul aria-hidden="true" className="absolute inset-0">
            {SHOWCASE_CARDS.map((card, i) => (
              <li
                key={i}
                data-sc-card
                data-depth={card.d}
                className="absolute w-[clamp(7rem,17vw,15rem)] -translate-x-1/2 -translate-y-1/2 will-change-transform max-md:[&:nth-child(n+5)]:hidden"
                style={{ left: `${50 + card.x}%`, top: `${50 + card.y}%`, rotate: `${card.r}deg`, scale: card.s }}
              >
                <div data-sc-inner className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] border-4 border-pb-paper shadow-float">
                  <img src={card.src} alt="" className="size-full object-cover" />
                </div>
              </li>
            ))}
          </ul>

          <div className="pallet-glass landing-showcase-panel relative z-10 flex max-w-3xl flex-col items-center gap-6 rounded-[2.75rem] px-6 py-10 text-center shadow-float md:px-12 md:py-14">
            <SplitHeadline
              id="showcase-title"
              lines={["Showcase, Sell &", "acquire crafts in our", "marketplace"]}
              className="text-[clamp(2.25rem,5.4vw,4.75rem)]"
            />
            <p className="max-w-md text-pretty leading-relaxed text-pb-ink-muted">
              Speak a 10-second voice note, enhance your photo in AI Studio, and publish to verified buyers in minutes.
            </p>
            <PillButton variant="ink" onClick={() => onNavigate("/seller/studio")}>
              Open AI Studio
            </PillButton>
          </div>
        </section>

        {/* Gateway */}
        <section ref={gatewayRef} aria-labelledby="gw-title" className="px-5 py-24 md:px-10 md:py-32">
          <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
            <div data-gw-frame className="relative aspect-[4/5] overflow-hidden rounded-[2.75rem] shadow-float md:aspect-[5/4] lg:aspect-[4/5]">
              <div data-gw-img className="absolute inset-0 will-change-transform">
                <img src={CRAFT_IMAGES.pottery} alt="Jaipur Blue Pottery craftsperson" className="size-full object-cover" />
              </div>
              <div aria-hidden="true" className="landing-scrim-soft absolute inset-x-0 bottom-0 h-28" />
              <span className="pallet-glass landing-chip-glass absolute bottom-5 left-5 rounded-full px-4 py-2 text-sm font-semibold text-pb-ink">
                Ramesh Kumhar · master potter, Jaipur
              </span>
            </div>
            <div className="flex flex-col items-start gap-6">
              <span className="rounded-full bg-pb-zest px-4 py-2 text-sm font-semibold text-[#0c1a3d]">
                Community
              </span>
              <SplitHeadline
                id="gw-title"
                lines={["Gateway to", "craftspeople"]}
                className="text-[clamp(2.5rem,6vw,5.5rem)]"
              />
              <p className="max-w-md text-pretty text-lg leading-relaxed text-pb-ink-muted">
                Discover master artisans, request custom wholesale batches, and build lasting partnerships with craft clusters.
              </p>
              <PillButton variant="tangerine" onClick={() => onNavigate(marketPath("artisans"))}>
                Explore Artisan Directory
              </PillButton>
            </div>
          </div>
        </section>

        {/* Trusted */}
        <section ref={trustedRef} aria-label="Trusted clusters and buyers" className="px-5 py-16 md:px-10 md:py-24">
          <div className="mx-auto flex max-w-7xl flex-col items-center gap-10 text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-pb-ink-muted">
              Trusted by artisan clusters, studios and B2B buyers
            </p>
            <ul className="grid w-full grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {TRUSTED_CLUSTERS.map((logo) => (
                <li
                  key={logo.name}
                  data-logo
                  className="flex items-center justify-center gap-3 rounded-2xl border border-pb-border bg-pb-paper px-4 py-5 shadow-card"
                >
                  <ClusterMark shape={logo.shape} />
                  <span className="text-sm font-bold tracking-tight text-pb-ink">{logo.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="footer" className="border-t border-pb-border bg-pb-paper px-5 py-16 md:px-10 md:py-24">
        <div className="mx-auto flex max-w-7xl flex-col gap-14">
          <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div className="flex flex-col gap-5">
              <div className="inline-flex items-center gap-2.5">
                <BrandMark className="size-8" />
                <span className="text-xl font-bold tracking-tight text-pb-ink">KalaSetu</span>
              </div>
              <p className="max-w-md text-lg leading-relaxed text-pb-ink-muted">
                The voice-first craft marketplace where artisans showcase, price fairly, and connect directly with global buyers.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (email.trim()) {
                  setSubscribed(true);
                  setEmail("");
                }
              }}
              className="flex flex-col gap-3"
            >
              <label htmlFor="newsletter-email" className="text-sm font-semibold text-pb-ink">
                Get curated cluster drops in your inbox
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="buyer@bazaarcollective.in"
                  className="h-12 flex-1 rounded-full border border-pb-border bg-pb-mist px-5 text-sm text-pb-ink placeholder:text-pb-ink-muted"
                />
                <PillButton type="submit" variant="ink">
                  {subscribed ? "Subscribed" : "Subscribe"}
                </PillButton>
              </div>
            </form>
          </div>

          <div className="grid gap-8 border-t border-pb-border pt-10 sm:grid-cols-3">
            <div>
              <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-pb-ink">Marketplace</h4>
              <ul className="flex flex-col gap-2.5 text-sm text-pb-ink-muted">
                <li>
                  <button type="button" onClick={() => onNavigate(marketPath("explore"))} className="hover:text-pb-ink cursor-pointer">
                    Browse crafts
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate(marketPath("artisans"))} className="hover:text-pb-ink cursor-pointer">
                    Artisan directory
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate("/seller/studio")} className="hover:text-pb-ink cursor-pointer">
                    AI Photo Studio
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate("/seller/pricing")} className="hover:text-pb-ink cursor-pointer">
                    Fair pricing assistant
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-pb-ink">Workspaces</h4>
              <ul className="flex flex-col gap-2.5 text-sm text-pb-ink-muted">
                <li>
                  <button type="button" onClick={() => onNavigate("/seller/dashboard")} className="hover:text-pb-ink cursor-pointer">
                    Artisan Seller Desk
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate("/buyer/dashboard")} className="hover:text-pb-ink cursor-pointer">
                    B2B Buyer Desk
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate("/admin")} className="hover:text-pb-ink cursor-pointer">
                    Admin Console
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-pb-ink">Account</h4>
              <ul className="flex flex-col gap-2.5 text-sm text-pb-ink-muted">
                <li>
                  <button type="button" onClick={() => openAuthModal("login", null)} className="hover:text-pb-ink cursor-pointer">
                    Log in
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => openAuthModal("register", null)} className="hover:text-pb-ink cursor-pointer">
                    Sign up
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onToggleTheme} className="hover:text-pb-ink cursor-pointer">
                    Switch to {theme === "dark" ? "Light" : "Dark"} mode
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 border-t border-pb-border pt-8 text-sm text-pb-ink-muted sm:flex-row sm:items-center">
            <p>© 2026 KalaSetu. All rights reserved.</p>
            <div className="flex items-center gap-3">
              {["IG", "X", "LI", "YT"].map((s) => (
                <span
                  key={s}
                  className="grid size-9 place-items-center rounded-full border border-pb-border bg-pb-mist text-xs font-bold text-pb-ink"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        </div>
      </footer>

      <AuthModal
        open={Boolean(authModal)}
        initialMode={authModal?.mode || "login"}
        initialRole={authModal?.role ?? null}
        onClose={closeAuthModal}
        onAuthenticated={(role, destination) => {
          onSelectRole?.(role);
          closeAuthModal();
          onNavigate(destination);
        }}
      />
    </div>
  );
}
