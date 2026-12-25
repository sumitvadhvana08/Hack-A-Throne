import { useEffect, useState } from "react";
import {
  Briefcase,
  Building2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Compass,
  Gem,
  Hammer,
  Heart,
  Home,
  Lamp,
  LayoutGrid,
  Leaf,
  Menu,
  MessageSquare,
  Package,
  Palette,
  Scissors,
  Settings,
  Shirt,
  Store,
  TreePine,
  User,
  Utensils,
  X,
} from "lucide-react";
import { BUYER_CATEGORY_LIST } from "./buyerData.ts";

interface CategoryDrawerProps {
  open: boolean;
  onClose: () => void;
  activeRoute: string;
  activeCategorySlug: string | null;
  quotationsCount: number;
  ordersCount: number;
  savedCount: number;
  basePath?: "/buyer" | "/marketplace";
  hideBuyerServices?: boolean;
  onNavigate: (path: string) => void;
  onSelectCategory: (slug: string, subcategory?: string) => void;
}

function getCategoryIcon(slug: string) {
  const cls = "size-4 shrink-0";
  switch (slug) {
    case "textiles":
      return <Shirt className={cls} />;
    case "pottery":
      return <Utensils className={cls} />;
    case "woodcraft":
      return <TreePine className={cls} />;
    case "jewelry":
      return <Gem className={cls} />;
    case "metalwork":
      return <Hammer className={cls} />;
    case "paintings":
      return <Palette className={cls} />;
    case "bamboo-cane":
      return <Leaf className={cls} />;
    case "home-decor":
      return <Lamp className={cls} />;
    case "leathercraft":
      return <Briefcase className={cls} />;
    case "embroidery":
      return <Scissors className={cls} />;
    default:
      return <Compass className={cls} />;
  }
}

export function CategoryDrawer({
  open,
  onClose,
  activeRoute,
  activeCategorySlug,
  quotationsCount,
  ordersCount,
  savedCount,
  basePath = "/buyer",
  hideBuyerServices = false,
  onNavigate,
  onSelectCategory,
}: CategoryDrawerProps) {
  const [expandedSlug, setExpandedSlug] = useState<string | null>("textiles");

  // Lock body scroll & Escape handler
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const go = (path: string) => {
    onNavigate(path);
    onClose();
  };

  const goCategory = (slug: string, subcategory?: string) => {
    onSelectCategory(slug, subcategory);
    onClose();
  };

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-300 ${
        open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
      aria-hidden={!open}
    >
      {/* Semi-transparent Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#0c1a3d]/50 backdrop-blur-[2px]"
      />

      {/* Drawer Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Explore KalaSetu categories"
        className={`relative flex h-full w-[320px] max-w-[88vw] flex-col rounded-r-3xl bg-pb-paper text-pb-ink shadow-float transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Navy Header */}
        <div className="flex items-center justify-between gap-3 rounded-tr-3xl bg-[#0c1a3d] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Menu className="size-5 text-pb-zest" />
            <span className="text-base font-bold tracking-tight">Explore KalaSetu</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close categories drawer"
            className="grid size-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {/* Marketplace Section */}
          <div>
            <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-pb-ink-muted">
              Marketplace
            </p>
            <ul className="space-y-0.5">
              <DrawerLink
                icon={<Home className="size-4" />}
                label="Home"
                active={activeRoute === "dashboard"}
                onClick={() => go(`${basePath}/${basePath === "/marketplace" ? "explore" : "dashboard"}`)}
              />
              <DrawerLink
                icon={<LayoutGrid className="size-4" />}
                label="All Products"
                active={activeRoute === "explore" && !activeCategorySlug}
                onClick={() => go(`${basePath}/explore`)}
              />
              <DrawerLink
                icon={<Store className="size-4" />}
                label="Discover Artisans"
                active={activeRoute === "artisans"}
                onClick={() => go(`${basePath}/artisans`)}
              />
            </ul>
          </div>

          <hr className="border-pb-border mx-2" />

          {/* Expandable Categories Section */}
          <div>
            <div className="flex items-center justify-between px-3 pb-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-pb-ink-muted">
                Shop by Category
              </p>
              <button
                type="button"
                onClick={() => go(`${basePath}/categories`)}
                className="text-[11px] font-semibold text-pb-ink underline decoration-pb-zest decoration-2 underline-offset-2 cursor-pointer"
              >
                View all
              </button>
            </div>
            <ul className="space-y-0.5">
              {BUYER_CATEGORY_LIST.map((cat) => {
                const isExpanded = expandedSlug === cat.slug;
                const isActive = activeCategorySlug === cat.slug;
                return (
                  <li key={cat.slug}>
                    <div
                      className={`flex items-center rounded-2xl transition-colors ${
                        isActive
                          ? "bg-pb-zest/30 text-pb-ink"
                          : "hover:bg-pb-mist text-pb-ink"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => goCategory(cat.slug)}
                        className="flex flex-1 items-center gap-3 px-3 py-2.5 text-left text-sm font-medium cursor-pointer min-w-0"
                      >
                        <span className={isActive ? "text-pb-ink" : "text-pb-ink-muted"}>
                          {getCategoryIcon(cat.slug)}
                        </span>
                        <span className="truncate">{cat.label}</span>
                      </button>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-label={`Toggle ${cat.label} subcategories`}
                        onClick={() =>
                          setExpandedSlug((prev) => (prev === cat.slug ? null : cat.slug))
                        }
                        className="p-2.5 mr-1 rounded-full text-pb-ink-muted hover:text-pb-ink cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="size-4" />
                        ) : (
                          <ChevronRight className="size-4" />
                        )}
                      </button>
                    </div>

                    {/* Accordion Subcategories */}
                    <div
                      className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                        isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                      }`}
                    >
                      <ul className="overflow-hidden pl-9 pr-3 space-y-0.5">
                        {cat.subcategories.map((sub) => (
                          <li key={sub}>
                            <button
                              type="button"
                              onClick={() => goCategory(cat.slug, sub)}
                              className="w-full rounded-xl px-3 py-1.5 text-left text-xs font-medium text-pb-ink-muted hover:bg-pb-mist hover:text-pb-ink transition-colors cursor-pointer"
                            >
                              {sub}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <hr className="border-pb-border mx-2" />

          {/* Buyer Services Section (also lets Sellers track outgoing quotes to other artisans) */}
          <div>
            <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-pb-ink-muted">
              {hideBuyerServices ? "My Buying Activity" : "Buyer Services"}
            </p>
            <ul className="space-y-0.5">
              <DrawerLink
                icon={<ClipboardList className="size-4" />}
                label="My Quotations"
                badge={quotationsCount}
                active={activeRoute === "quotations"}
                onClick={() => go(`${basePath}/quotations`)}
              />
              <DrawerLink
                icon={<Package className="size-4" />}
                label="My Orders"
                badge={ordersCount}
                active={activeRoute === "orders"}
                onClick={() => go(`${basePath}/orders`)}
              />
              {!hideBuyerServices && (
                <DrawerLink
                  icon={<Heart className="size-4" />}
                  label="Saved Products"
                  badge={savedCount}
                  active={activeRoute === "saved"}
                  onClick={() => go("/buyer/saved")}
                />
              )}
              <DrawerLink
                icon={<MessageSquare className="size-4" />}
                label="Messages"
                active={activeRoute === "messages"}
                onClick={() => go(`${basePath}/messages`)}
              />
            </ul>
          </div>

          {!hideBuyerServices && (
            <>
              <hr className="border-pb-border mx-2" />

              {/* Account Section */}
              <div className="pb-4">
                <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-pb-ink-muted">
                  Account
                </p>
                <ul className="space-y-0.5">
                  <DrawerLink
                    icon={<User className="size-4" />}
                    label="User Profile"
                    active={activeRoute === "profile"}
                    onClick={() => go("/buyer/profile")}
                  />
                  <DrawerLink
                    icon={<Building2 className="size-4" />}
                    label="Organization Profile"
                    active={false}
                    onClick={() => go("/buyer/profile")}
                  />
                  <DrawerLink
                    icon={<Settings className="size-4" />}
                    label="Settings"
                    active={activeRoute === "settings"}
                    onClick={() => go("/buyer/settings")}
                  />
                </ul>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

function DrawerLink({
  icon,
  label,
  active,
  badge,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  badge?: number;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
          active
            ? "bg-pb-ink text-pb-paper"
            : "text-pb-ink hover:bg-pb-mist"
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <span className={active ? "text-pb-zest" : "text-pb-ink-muted"}>{icon}</span>
          <span className="truncate">{label}</span>
        </span>
        {badge && badge > 0 ? (
          <span
            className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center ${
              active ? "bg-pb-zest text-[#0c1a3d]" : "bg-pb-mist text-pb-ink"
            }`}
          >
            {badge}
          </span>
        ) : null}
      </button>
    </li>
  );
}
