import { Home, Menu, Store } from "lucide-react";
import { SECONDARY_NAV_CATEGORIES } from "./buyerData.ts";

interface SecondaryNavbarProps {
  activeCategorySlug: string | null;
  isHomeActive: boolean;
  isArtisansActive: boolean;
  onOpenDrawer: () => void;
  onGoHome: () => void;
  onSelectCategory: (slug: string) => void;
  onOpenArtisans: () => void;
}

export function SecondaryNavbar({
  activeCategorySlug,
  isHomeActive,
  isArtisansActive,
  onOpenDrawer,
  onGoHome,
  onSelectCategory,
  onOpenArtisans,
}: SecondaryNavbarProps) {
  return (
    <div className="md:sticky md:top-[61px] z-20 w-full bg-pb-paper/95 backdrop-blur-md border-b border-pb-border shadow-xs">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-14 flex items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar">
        {/* Prominent All Drawer Trigger */}
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open all categories menu"
          className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-[#0c1a3d] hover:bg-[#1b2f63] text-white text-sm font-semibold shrink-0 transition-colors cursor-pointer shadow-xs"
        >
          <Menu className="size-4" />
          <span>All</span>
        </button>

        <button
          type="button"
          onClick={onGoHome}
          className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 cursor-pointer shrink-0 ${
            isHomeActive
              ? "bg-pb-ink text-pb-paper font-semibold"
              : "text-pb-ink-muted hover:text-pb-ink hover:bg-pb-mist"
          }`}
        >
          <Home className="size-4" />
          <span>Home</span>
        </button>

        <span aria-hidden="true" className="h-5 w-px bg-pb-border shrink-0 mx-1" />

        {/* Horizontal Category Links */}
        <nav aria-label="Marketplace categories" className="flex items-center gap-1 sm:gap-1.5">
          {SECONDARY_NAV_CATEGORIES.map((cat) => {
            const active = activeCategorySlug === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                className={`relative h-9 px-3.5 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 cursor-pointer shrink-0 ${
                  active
                    ? "bg-pb-zest text-[#0c1a3d] font-semibold"
                    : "text-pb-ink-muted hover:text-pb-ink hover:bg-pb-mist"
                }`}
              >
                {cat.shortLabel}
              </button>
            );
          })}

          <span aria-hidden="true" className="h-5 w-px bg-pb-border shrink-0 mx-1" />

          <button
            type="button"
            onClick={onOpenArtisans}
            className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 cursor-pointer shrink-0 ${
              isArtisansActive
                ? "bg-pb-ink text-pb-paper font-semibold"
                : "text-pb-ink-muted hover:text-pb-ink hover:bg-pb-mist"
            }`}
          >
            <Store className="size-4" />
            <span>Artisans</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
