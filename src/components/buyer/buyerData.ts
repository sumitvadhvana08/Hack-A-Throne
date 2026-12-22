import banarasiSilkImg from "../../assets/images/craft_banarasi_silk_1797765146892.jpg";
import bluePotteryImg from "../../assets/images/craft_blue_pottery_1797765149344.jpg";
import dhokraBrassImg from "../../assets/images/craft_dhokra_brass_1797765148418.jpg";
import kutchShawlImg from "../../assets/images/craft_kutch_shawl_1797765150017.jpg";
import terracottaImg from "../../assets/images/craft_terracotta_necklace_1797765148686.jpg";
import woodenElephantImg from "../../assets/images/craft_wooden_elephant_1797765149498.jpg";
import bidriVaseImg from "../../assets/images/landing_craft_bidri_vase_1797875784721.jpg";
import blockprintImg from "../../assets/images/landing_craft_blockprint_1797875763904.jpg";
import caneBasketImg from "../../assets/images/landing_craft_cane_basket_1797875758851.jpg";
import madhubaniImg from "../../assets/images/landing_craft_madhubani_1797875768353.jpg";
import heroLoomImg from "../../assets/images/landing_hero_loom_workshop_1797875755642.jpg";
import studioAiImg from "../../assets/images/landing_story_studio_ai_1797875755736.jpg";
import type { CraftCategory, Product } from "../../types/index.ts";

export interface BuyerCategoryDef {
  slug: string;
  label: string;
  shortLabel: string;
  baseCategory: CraftCategory;
  description: string;
  image: string;
  subcategories: string[];
  featuredInNav?: boolean;
  keywords: string[];
}

export const BUYER_MEDIA = {
  banarasiSilkImg,
  bluePotteryImg,
  dhokraBrassImg,
  kutchShawlImg,
  terracottaImg,
  woodenElephantImg,
  bidriVaseImg,
  blockprintImg,
  caneBasketImg,
  madhubaniImg,
  heroLoomImg,
  studioAiImg,
} as const;

export const BUYER_CATEGORY_LIST: BuyerCategoryDef[] = [
  {
    slug: "textiles",
    label: "Textiles & Handloom",
    shortLabel: "Textiles",
    baseCategory: "textile",
    description: "Handwoven sarees, block-printed cottons, shawls, and loom-crafted fabrics.",
    image: banarasiSilkImg,
    subcategories: ["Sarees", "Handwoven Fabrics", "Rugs & Carpets", "Cushion Covers", "Shawls & Stoles"],
    featuredInNav: true,
    keywords: ["saree", "silk", "cotton", "handloom", "fabric", "block print", "stole", "shawl", "textile"],
  },
  {
    slug: "pottery",
    label: "Pottery & Ceramics",
    shortLabel: "Pottery",
    baseCategory: "pottery",
    description: "Jaipur blue pottery, studio stoneware, terracotta planters, and glazed tableware.",
    image: bluePotteryImg,
    subcategories: ["Blue Pottery", "Ceramic Vases", "Tableware", "Terracotta", "Planters"],
    featuredInNav: true,
    keywords: ["pottery", "ceramic", "vase", "clay", "glazed", "blue pottery", "terracotta"],
  },
  {
    slug: "woodcraft",
    label: "Woodcraft",
    shortLabel: "Woodcraft",
    baseCategory: "wood",
    description: "Hand-carved rosewood sculptures, lattice panels, and heritage wooden decor.",
    image: woodenElephantImg,
    subcategories: ["Sculptures", "Carved Boxes", "Wall Panels", "Table Accents", "Toys"],
    featuredInNav: true,
    keywords: ["wood", "rosewood", "sheesham", "carved", "elephant", "lattice", "jali"],
  },
  {
    slug: "jewelry",
    label: "Handmade Jewelry",
    shortLabel: "Jewelry",
    baseCategory: "jewelry",
    description: "Terracotta, oxidized brass, and artisanal beaded necklaces and earrings.",
    image: terracottaImg,
    subcategories: ["Necklaces", "Earrings", "Bangles", "Beaded Sets", "Statement Pieces"],
    featuredInNav: true,
    keywords: ["jewelry", "necklace", "earring", "bead", "terracotta", "brass necklace"],
  },
  {
    slug: "metalwork",
    label: "Metalwork",
    shortLabel: "Metalwork",
    baseCategory: "metalwork",
    description: "Lost-wax Dhokra figurines, brass lamps, Bidri vessels, and hammered copper.",
    image: dhokraBrassImg,
    subcategories: ["Dhokra Art", "Brass Lamps", "Figurines", "Copperware", "Bidri Inlay"],
    featuredInNav: true,
    keywords: ["brass", "dhokra", "metal", "copper", "lamp", "figurine", "bronze", "bidri"],
  },
  {
    slug: "paintings",
    label: "Paintings & Art",
    shortLabel: "Paintings",
    baseCategory: "textile",
    description: "Madhubani, Warli, Pattachitra, and traditional Indian folk art canvases.",
    image: madhubaniImg,
    subcategories: ["Madhubani", "Warli Art", "Pattachitra", "Miniature Art", "Framed Prints"],
    featuredInNav: true,
    keywords: ["painting", "madhubani", "warli", "folk art", "canvas", "art"],
  },
  {
    slug: "home-decor",
    label: "Home Decor",
    shortLabel: "Home Decor",
    baseCategory: "metalwork",
    description: "Statement Bidri vases, handcrafted accents, lanterns, and boutique tabletop pieces.",
    image: bidriVaseImg,
    subcategories: ["Vases & Urns", "Lanterns", "Tabletop Accents", "Wall Hangings", "Festive Decor"],
    featuredInNav: true,
    keywords: ["decor", "bidri", "urn", "vase", "interior", "hospitality", "lantern"],
  },
  {
    slug: "bamboo-cane",
    label: "Bamboo & Cane",
    shortLabel: "Bamboo & Cane",
    baseCategory: "wood",
    description: "Eco-friendly hand-woven baskets, trays, lighting shades, and cane storage.",
    image: caneBasketImg,
    subcategories: ["Woven Baskets", "Serving Trays", "Lamp Shades", "Storage Bins", "Eco Gifting"],
    featuredInNav: true,
    keywords: ["bamboo", "cane", "basket", "woven", "eco", "assam"],
  },
  {
    slug: "leathercraft",
    label: "Leathercraft",
    shortLabel: "Leathercraft",
    baseCategory: "jewelry",
    description: "Hand-tooled leather bags, journals, wallets, and heritage travel goods.",
    image: studioAiImg,
    subcategories: ["Handbags", "Travel Pouches", "Journals", "Wallets", "Belts"],
    featuredInNav: false,
    keywords: ["leather", "bag", "journal", "wallet", "craft"],
  },
  {
    slug: "embroidery",
    label: "Embroidery",
    shortLabel: "Embroidery",
    baseCategory: "textile",
    description: "Kutch mirror work, Chikankari, Kantha stitch, and artisanal cushion covers.",
    image: kutchShawlImg,
    subcategories: ["Kutch Mirror Work", "Cushion Covers", "Kantha Stitch", "Chikankari", "Table Runners"],
    featuredInNav: false,
    keywords: ["embroidery", "kutch", "mirror", "cushion", "kantha", "chikankari", "shawl"],
  },
];

export const SECONDARY_NAV_CATEGORIES = BUYER_CATEGORY_LIST.filter((c) => c.featuredInNav);

export interface PromoSlide {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  primaryCta: string;
  primaryPath: string;
  secondaryCta: string;
  secondaryPath: string;
  image: string;
  imageAlt: string;
  caption: string;
  highlight: string;
  surfaceClass: string;
}

export const PROMO_SLIDES: PromoSlide[] = [
  {
    id: "slide-treasures",
    eyebrow: "Direct Artisan Sourcing",
    title: "Discover India's Handcrafted Treasures",
    description:
      "Source authentic handcrafted products directly from India's skilled artisans. Explore unique collections, connect with makers and source in bulk.",
    primaryCta: "Explore Marketplace",
    primaryPath: "/buyer/explore",
    secondaryCta: "Discover Artisans",
    secondaryPath: "/buyer/artisans",
    image: heroLoomImg,
    imageAlt: "Master weaver working on a traditional Indian handloom",
    caption: "Verified Clusters · Varanasi, Jaipur, Kutch & Bankura",
    highlight: "40+ craft clusters",
    surfaceClass: "from-[#f8f3ea] via-[#f2ece1] to-[#e7dfd1] dark:from-[#162138] dark:via-[#121c30] dark:to-[#0f1728]",
  },
  {
    id: "slide-textiles",
    eyebrow: "Seasonal Collection",
    title: "Handloom & Textile Collections",
    description:
      "Discover authentic Banarasi silks, block-printed cottons, and Kutch embroidered shawls woven for boutiques and global retailers.",
    primaryCta: "Explore Textiles",
    primaryPath: "/buyer/category/textiles",
    secondaryCta: "View Embroidery",
    secondaryPath: "/buyer/category/embroidery",
    image: blockprintImg,
    imageAlt: "Traditional hand block-printed Indian textiles",
    caption: "Natural dyes & small-batch handloom weaving",
    highlight: "MOQ from 3 units",
    surfaceClass: "from-[#e9f0fa] via-[#e2ebfa] to-[#dce7f8] dark:from-[#13223b] dark:via-[#101c31] dark:to-[#0e1729]",
  },
  {
    id: "slide-bulk",
    eyebrow: "B2B Wholesale Desk",
    title: "Source in Bulk, Directly from Makers",
    description:
      "Connect directly with verified craft clusters, compare transparent MOQs, negotiate fair bulk pricing, and track every order live.",
    primaryCta: "Start Sourcing",
    primaryPath: "/buyer/explore",
    secondaryCta: "My Quotations",
    secondaryPath: "/buyer/quotations",
    image: bidriVaseImg,
    imageAlt: "Handcrafted Bidri decorative metal vase with silver inlay",
    caption: "Zero middlemen · Export-safe packaging",
    highlight: "Up to 12% bulk tiers",
    surfaceClass: "from-[#f5ece4] via-[#f0e5d9] to-[#e8dacb] dark:from-[#1f1e2e] dark:via-[#181a2b] dark:to-[#111829]",
  },
];

// Supplementary demo listings so all 10 marketplace categories show rich, matched photography
export interface CatalogProduct extends Product {
  categorySlug: string;
  subcategory: string;
  isFeatured?: boolean;
  isDemoSupplement?: boolean;
}

export const DEMO_SUPPLEMENT_PRODUCTS: CatalogProduct[] = [
  {
    id: "demo-bamboo-01",
    sku: "KS-ASM-7011",
    artisanId: "art-rajeshwar",
    artisanName: "Bikash Borah",
    cluster: "Nalbari Bamboo Guild",
    state: "Assam",
    category: "wood",
    categorySlug: "bamboo-cane",
    subcategory: "Woven Baskets",
    imageUrl: caneBasketImg,
    titleEn: "Hand-Woven Assam Bamboo & Cane Storage Basket Set",
    titleHi: "हाथ से बुनी असम बांस और बेंत की टोकरी",
    descriptionEn:
      "Lightweight, durable baskets hand-woven from seasoned Assam bamboo strips. Ideal for eco-conscious hospitality, organic retail displays, and sustainable gifting hampers.",
    descriptionHi:
      "असम के कारीगरों द्वारा तैयार प्राकृतिक बांस की मजबूत और टिकाऊ टोकरी।",
    bulletsEn: [
      "100% biodegradable natural bamboo & cane",
      "Breathable twill weave for hampers and storage",
      "Stackable sizes for efficient B2B shipping",
    ],
    bulletsHi: ["100% प्राकृतिक बांस और बेंत", "गिफ्ट हैंपर के लिए उपयुक्त"],
    tags: ["bamboo", "cane", "basket", "woven", "eco", "assam"],
    materials: ["Seasoned Bamboo", "Natural Cane"],
    color: "Natural Honey Bamboo",
    dimensions: "32cm × 24cm × 16cm",
    weight: "340 g",
    productionDays: 6,
    hsnCode: "4602",
    gemCategory: "Handcrafted Bamboo & Cane Products",
    rawMaterialCost: 110,
    laborHours: 3,
    hourlyLaborRate: 50,
    packagingCost: 30,
    suggestedPrice: 350,
    priceRangeMin: 290,
    priceRangeMax: 420,
    price: 350,
    moq: 30,
    stock: 120,
    inStock: true,
    published: true,
    moderated: true,
    status: "published",
    dataOrigin: "simulated_seed",
    createdAt: "2026-12-15T10:00:00Z",
    updatedAt: "2026-12-19T10:00:00Z",
    views: 88,
    inquiriesCount: 0,
    sourceLanguage: "en",
    isFeatured: true,
    isDemoSupplement: true,
  },
  {
    id: "demo-madhubani-01",
    sku: "KS-BIH-8022",
    artisanId: "art-lakshmi",
    artisanName: "Sunita Jha",
    cluster: "Mithila Painting Collective",
    state: "Bihar",
    category: "textile",
    categorySlug: "paintings",
    subcategory: "Madhubani",
    imageUrl: madhubaniImg,
    titleEn: "Authentic Madhubani Folk Art Painting on Handmade Paper",
    titleHi: "मधुबनी लोक कला चित्रकारी (हस्तनिर्मित कागज)",
    descriptionEn:
      "Intricate double-line Mithila painting drawn with bamboo nibs and natural mineral pigments. Suited for boutique wall galleries, heritage hotels, and corporate art gifting.",
    descriptionHi:
      "प्राकृतिक रंगों और बांस की कलम से बनी पारंपरिक मधुबनी पेंटिंग।",
    bulletsEn: [
      "Hand-painted with natural vegetable & mineral dyes",
      "Archival acid-free handmade cotton paper",
      "Flat-packed with protective glassine sheets",
    ],
    bulletsHi: ["प्राकृतिक रंगों से हस्तनिर्मित", "फ्रेमिंग के लिए तैयार"],
    tags: ["madhubani", "painting", "folk art", "bihar", "mithila", "wall art"],
    materials: ["Handmade Cotton Paper", "Natural Pigments"],
    color: "Multicolor Traditional",
    dimensions: "40cm × 55cm",
    weight: "180 g",
    productionDays: 8,
    hsnCode: "9701",
    gemCategory: "Traditional Indian Folk Paintings",
    rawMaterialCost: 220,
    laborHours: 10,
    hourlyLaborRate: 55,
    packagingCost: 60,
    suggestedPrice: 950,
    priceRangeMin: 800,
    priceRangeMax: 1200,
    price: 950,
    moq: 10,
    stock: 35,
    inStock: true,
    published: true,
    moderated: true,
    status: "published",
    dataOrigin: "simulated_seed",
    createdAt: "2026-12-16T10:00:00Z",
    updatedAt: "2026-12-19T12:00:00Z",
    views: 104,
    inquiriesCount: 0,
    sourceLanguage: "hi",
    isFeatured: true,
    isDemoSupplement: true,
  },
  {
    id: "demo-bidri-01",
    sku: "KS-KAR-9004",
    artisanId: "art-rajeshwar",
    artisanName: "Imran Qadri",
    cluster: "Bidar Silver Inlay Guild",
    state: "Karnataka",
    category: "metalwork",
    categorySlug: "home-decor",
    subcategory: "Vases & Urns",
    imageUrl: bidriVaseImg,
    titleEn: "Bidriware Silver-Inlaid Decorative Table Vase",
    titleHi: "बीदरी चांदी जड़ित सजावटी फूलदान",
    descriptionEn:
      "Matte blackened zinc-copper vessel hand-inlaid with delicate pure silver floral scrollwork from Bidar. A luxury statement piece for interior designers and corporate gifting.",
    descriptionHi:
      "बीदर की पारंपरिक चांदी जड़ाई कला से सजा काला मैट फूलदान।",
    bulletsEn: [
      "Authentic Bidar silver-wire inlay craftsmanship",
      "Velvet presentation box included for gifting",
      "Tarnish-resistant traditional matte finish",
    ],
    bulletsHi: ["असली बीदरी चांदी जड़ाई", "लग्जरी गिफ्ट बॉक्स शामिल"],
    tags: ["bidri", "home decor", "vase", "inlay", "karnataka", "luxury gift"],
    materials: ["Zinc-Copper Alloy", "Silver Wire Inlay"],
    color: "Matte Black & Silver",
    dimensions: "22cm H × 11cm Dia",
    weight: "840 g",
    productionDays: 14,
    hsnCode: "8306",
    gemCategory: "Decorative Metal Home Accents",
    rawMaterialCost: 920,
    laborHours: 16,
    hourlyLaborRate: 70,
    packagingCost: 140,
    suggestedPrice: 2850,
    priceRangeMin: 2450,
    priceRangeMax: 3400,
    price: 2850,
    moq: 5,
    stock: 18,
    inStock: true,
    published: true,
    moderated: true,
    status: "published",
    dataOrigin: "simulated_seed",
    createdAt: "2026-12-17T09:00:00Z",
    updatedAt: "2026-12-20T09:00:00Z",
    views: 132,
    inquiriesCount: 0,
    sourceLanguage: "en",
    isFeatured: true,
    isDemoSupplement: true,
  },
  {
    id: "demo-blockprint-01",
    sku: "KS-RAJ-1088",
    artisanId: "art-meera",
    artisanName: "Anil Chhipa",
    cluster: "Bagru Block Print Hub",
    state: "Rajasthan",
    category: "textile",
    categorySlug: "textiles",
    subcategory: "Handwoven Fabrics",
    imageUrl: blockprintImg,
    titleEn: "Hand Block-Printed Natural Indigo Cotton Fabric (10m Lot)",
    titleHi: "हाथ से ब्लॉक प्रिंटेड प्राकृतिक नील कॉटन कपड़ा",
    descriptionEn:
      "Breathable handloom cotton fabric stamped with carved teakwood blocks using natural indigo and madder dyes in Bagru. Supplied in consistent 10-meter wholesale bolts.",
    descriptionHi:
      "प्राकृतिक रंगों से बगरू ब्लॉक प्रिंट तकनीक द्वारा तैयार शुद्ध सूती कपड़ा।",
    bulletsEn: [
      "100% pure cotton, pre-washed for color fastness",
      "Carved wooden block printing by Bagru artisans",
      "Ideal for apparel brands and home furnishings",
    ],
    bulletsHi: ["100% शुद्ध सूती कपड़ा", "बगरू पारंपरिक ब्लॉक प्रिंट"],
    tags: ["block print", "indigo", "cotton", "fabric", "textile", "bagru"],
    materials: ["Handloom Cotton", "Natural Indigo Dye"],
    color: "Indigo & Natural Cream",
    dimensions: "10m × 1.1m",
    weight: "1.1 kg",
    productionDays: 7,
    hsnCode: "5208",
    gemCategory: "Handloom Printed Cotton Fabrics",
    rawMaterialCost: 580,
    laborHours: 8,
    hourlyLaborRate: 60,
    packagingCost: 70,
    suggestedPrice: 1450,
    priceRangeMin: 1200,
    priceRangeMax: 1750,
    price: 1450,
    moq: 10,
    stock: 60,
    inStock: true,
    published: true,
    moderated: true,
    status: "published",
    dataOrigin: "simulated_seed",
    createdAt: "2026-12-17T14:00:00Z",
    updatedAt: "2026-12-20T11:00:00Z",
    views: 91,
    inquiriesCount: 0,
    sourceLanguage: "hi",
    isFeatured: true,
    isDemoSupplement: true,
  },
];

export function resolveCategorySlug(product: Product): string {
  const withSlug = product as Partial<CatalogProduct>;
  if (withSlug.categorySlug) return withSlug.categorySlug;

  const text = `${product.titleEn} ${product.tags.join(" ")} ${product.materials.join(" ")}`.toLowerCase();
  if (text.includes("bamboo") || text.includes("cane") || text.includes("basket")) return "bamboo-cane";
  if (text.includes("madhubani") || text.includes("painting") || text.includes("warli")) return "paintings";
  if (text.includes("bidri")) return "home-decor";
  if (text.includes("embroid") || text.includes("kutch") || text.includes("mirror")) return "embroidery";
  if (text.includes("leather")) return "leathercraft";

  switch (product.category) {
    case "pottery":
      return "pottery";
    case "wood":
      return "woodcraft";
    case "jewelry":
      return "jewelry";
    case "metalwork":
      return "metalwork";
    default:
      return "textiles";
  }
}

export function getCategoryBySlug(slug: string): BuyerCategoryDef | undefined {
  return BUYER_CATEGORY_LIST.find((c) => c.slug === slug);
}

export function productMatchesCategory(product: Product, categorySlug: string): boolean {
  if (!categorySlug || categorySlug === "all") return true;
  const resolved = resolveCategorySlug(product);
  if (resolved === categorySlug) return true;
  const def = getCategoryBySlug(categorySlug);
  if (!def) return false;
  // Also allow cross-matching embroidery items inside textiles
  if (categorySlug === "textiles" && product.category === "textile") return true;
  if (categorySlug === "home-decor" && (product.category === "pottery" || product.category === "metalwork")) {
    return product.tags.some((t) => t.toLowerCase().includes("decor") || t.toLowerCase().includes("vase"));
  }
  return false;
}

export function productMatchesSubcategory(product: Product, subcategory: string): boolean {
  if (!subcategory || subcategory === "all") return true;
  const sub = subcategory.toLowerCase();
  const hay = `${product.titleEn} ${product.descriptionEn} ${product.tags.join(" ")} ${
    (product as Partial<CatalogProduct>).subcategory || ""
  }`.toLowerCase();
  const tokens = sub.split(/\s+|&/).filter((t) => t.length > 2);
  return tokens.some((tok) => hay.includes(tok));
}
