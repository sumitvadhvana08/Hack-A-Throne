import banarasiSilkImg from "../../assets/images/craft_banarasi_silk_1797765146892.jpg";
import bluePotteryImg from "../../assets/images/craft_blue_pottery_1797765149344.jpg";
import dhokraBrassImg from "../../assets/images/craft_dhokra_brass_1797765148418.jpg";
import kutchShawlImg from "../../assets/images/craft_kutch_shawl_1797765150017.jpg";
import terracottaImg from "../../assets/images/craft_terracotta_necklace_1797765148686.jpg";
import woodenElephantImg from "../../assets/images/craft_wooden_elephant_1797765149498.jpg";

export const CRAFT_IMAGES = {
  silk: banarasiSilkImg,
  pottery: bluePotteryImg,
  brass: dhokraBrassImg,
  shawl: kutchShawlImg,
  terracotta: terracottaImg,
  wood: woodenElephantImg,
} as const;

export const NAV_LINKS = [
  { label: "Story", href: "#story" },
  { label: "Marketplace", href: "#marketplace" },
  { label: "Plans", href: "#membership" },
  { label: "Community", href: "#community" },
  { label: "Showcase", href: "#showcase" },
];

export type TileColor = "zest" | "tangerine" | "blush" | "ice" | "ink";
export type TileIcon = "palette" | "brush" | "sparkle" | "heart";

export interface HeroTile {
  x: number;
  y: number;
  w: number;
  h: number;
  depth: 1 | 2 | 3;
  src?: string;
  color?: TileColor;
  icon?: TileIcon;
  mobile?: boolean;
}

export const HERO_TILES: HeroTile[] = [
  { x: 4, y: 11, w: 2.2, h: 2.2, depth: 3, src: CRAFT_IMAGES.silk, mobile: true },
  { x: 15, y: 5, w: 1.2, h: 1.2, depth: 1, color: "zest", icon: "sparkle" },
  { x: 23, y: 15, w: 1.6, h: 2, depth: 2, src: CRAFT_IMAGES.pottery, mobile: true },
  { x: 36, y: 4, w: 1, h: 1, depth: 1, color: "blush" },
  { x: 49, y: 3, w: 0.8, h: 0.8, depth: 2, color: "zest" },
  { x: 60, y: 5, w: 1.3, h: 1.3, depth: 2, color: "tangerine", icon: "brush" },
  { x: 72, y: 11, w: 2, h: 2.4, depth: 3, src: CRAFT_IMAGES.brass, mobile: true },
  { x: 87, y: 5, w: 1.4, h: 1.4, depth: 1, src: CRAFT_IMAGES.shawl },
  { x: 92, y: 22, w: 1.1, h: 1.1, depth: 2, color: "ice", icon: "heart", mobile: true },
  { x: 2, y: 35, w: 1.3, h: 1.6, depth: 1, color: "tangerine" },
  { x: 5, y: 52, w: 2.2, h: 2.2, depth: 3, src: CRAFT_IMAGES.terracotta },
  { x: 3, y: 76, w: 1.2, h: 1.2, depth: 2, color: "zest", icon: "palette" },
  { x: 15, y: 80, w: 1.6, h: 1.6, depth: 1, src: CRAFT_IMAGES.wood, mobile: true },
  { x: 19, y: 62, w: 1, h: 1, depth: 2, color: "ice" },
  { x: 30, y: 27, w: 0.8, h: 0.8, depth: 1, color: "tangerine" },
  { x: 65, y: 23, w: 0.9, h: 0.9, depth: 1, color: "zest" },
  { x: 84, y: 37, w: 1.8, h: 2.2, depth: 2, src: CRAFT_IMAGES.silk },
  { x: 93, y: 54, w: 1.2, h: 1.2, depth: 3, color: "blush", icon: "sparkle", mobile: true },
  { x: 77, y: 61, w: 1, h: 1, depth: 1, color: "tangerine" },
  { x: 82, y: 72, w: 2.2, h: 2.2, depth: 3, src: CRAFT_IMAGES.pottery },
  { x: 72, y: 86, w: 1.1, h: 1.1, depth: 1, color: "zest", mobile: true },
  { x: 95, y: 86, w: 1, h: 1.3, depth: 2, src: CRAFT_IMAGES.brass },
  { x: 58, y: 88, w: 1.2, h: 1.2, depth: 2, src: CRAFT_IMAGES.shawl, mobile: true },
  { x: 41, y: 90, w: 1.4, h: 1, depth: 1, color: "ink", icon: "palette" },
  { x: 28, y: 87, w: 1, h: 1, depth: 2, color: "blush" },
  { x: 1, y: 92, w: 1, h: 1, depth: 1, color: "blush", mobile: true },
];

export const STORY_CARDS = [
  {
    title: "Made in the cluster",
    text: "Capture handloom, pottery, and metalwork in your own language with voice-first AI cataloging.",
    tag: "Process",
    src: CRAFT_IMAGES.silk,
    alt: "Banarasi handloom silk weaving",
  },
  {
    title: "Enhanced in Studio",
    text: "Turn workshop photos into clean studio-grade product shots with transparent fair pricing.",
    tag: "AI Studio",
    src: CRAFT_IMAGES.pottery,
    alt: "Jaipur blue pottery vessel",
  },
  {
    title: "Found by B2B buyers",
    text: "Boutiques and global retailers discover verified artisans directly without middlemen.",
    tag: "Trust",
    src: CRAFT_IMAGES.brass,
    alt: "Bastar Dhokra brass craft",
  },
  {
    title: "Carried forward",
    text: "Offline-ready queues, instant quotations, and fair payouts back to every craft cluster.",
    tag: "Fair Trade",
    src: CRAFT_IMAGES.shawl,
    alt: "Kutch embroidered shawl",
  },
];

export const MEMBERSHIP_PLANS = [
  {
    name: "Artisan",
    price: "Free",
    unit: "forever",
    blurb: "For individual weavers, potters, and makers starting online.",
    features: [
      "Voice-first AI cataloging",
      "Studio photo enhancement",
      "Offline-ready listing queue",
      "Multilingual regional support",
    ],
    cta: "Open Seller Studio",
    route: "/seller/studio",
    tilt: -7,
    popular: false,
  },
  {
    name: "Cluster Pro",
    price: "₹0",
    unit: "/ demo",
    blurb: "For artisan collectives selling wholesale & retail.",
    features: [
      "Unlimited craft listings",
      "AI Fair Pricing Assistant",
      "Direct B2B quotation desk",
      "Cluster analytics & insights",
      "Verified artisan badge",
    ],
    cta: "Enter Seller Dashboard",
    route: "/seller/dashboard",
    tilt: 2,
    popular: true,
  },
  {
    name: "Buyer Desk",
    price: "B2B",
    unit: "verified",
    blurb: "For boutiques, curators, and ethical sourcing teams.",
    features: [
      "Direct artisan cluster sourcing",
      "Bulk RFQ & custom orders",
      "Saved craft collections",
      "Verified provenance & tracking",
    ],
    cta: "Explore Marketplace",
    route: "/buyer/explore",
    tilt: 7,
    popular: false,
  },
];

export const MARQUEE_ITEMS = ["Showcase", "Catalog", "Price Fairly", "Source Direct", "Connect", "Create"];
export const MARQUEE_ITEMS_ALT = ["Voice-First AI", "Verified Clusters", "Zero Middlemen", "Heritage Crafts"];

export const SHOWCASE_CARDS = [
  { src: CRAFT_IMAGES.silk, x: -36, y: -24, r: -11, s: 0.95, d: 1.2 },
  { src: CRAFT_IMAGES.pottery, x: 33, y: -28, r: 8, s: 0.88, d: 1.5 },
  { src: CRAFT_IMAGES.brass, x: -38, y: 26, r: 6, s: 0.9, d: 0.8 },
  { src: CRAFT_IMAGES.shawl, x: 37, y: 25, r: -7, s: 1, d: 1.1 },
  { src: CRAFT_IMAGES.terracotta, x: -12, y: -40, r: 4, s: 0.72, d: 1.7 },
  { src: CRAFT_IMAGES.wood, x: 14, y: 40, r: -4, s: 0.76, d: 0.6 },
];

export const TRUSTED_CLUSTERS = [
  { name: "Varanasi Looms", shape: "circle" },
  { name: "Jaipur Pottery", shape: "square" },
  { name: "Bastar Dhokra", shape: "triangle" },
  { name: "Kutch Weavers", shape: "ring" },
  { name: "Mysuru Inlay", shape: "diamond" },
  { name: "Bazaar Collective", shape: "bars" },
] as const;
