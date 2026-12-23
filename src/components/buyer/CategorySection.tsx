import { useRef } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { BUYER_CATEGORY_LIST, type BuyerCategoryDef } from "./buyerData.ts";

interface CategorySectionProps {
  countsBySlug: Record<string, number>;
  onSelectCategory: (slug: string) => void;
  onViewAll: () => void;
}

export function CategorySection({
  countsBySlug,
  onSelectCategory,
  onViewAll,
}: CategorySectionProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollRow = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.72, 260), behavior: "smooth" });
  };

  return (
    <section aria-labelledby="shop-by-category-heading" className="space-y-5">
      {/* Header */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2
            id="shop-by-category-heading"
            className="text-2xl sm:text-[1.75rem] font-bold tracking-tight text-pb-ink"
          >
            Shop by Category
          </h2>
          <p className="text-sm text-pb-ink-muted mt-1">
            Explore handcrafted products across India.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 mr-1">
            <button
              type="button"
              onClick={() => scrollRow(-1)}
              aria-label="Scroll categories left"
              className="grid size-9 place-items-center rounded-full border border-pb-border bg-pb-paper text-pb-ink hover:bg-pb-mist transition-colors cursor-pointer"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRow(1)}
              aria-label="Scroll categories right"
              className="grid size-9 place-items-center rounded-full border border-pb-border bg-pb-paper text-pb-ink hover:bg-pb-mist transition-colors cursor-pointer"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1.5 rounded-full bg-pb-paper border border-pb-border px-4 py-2 text-xs font-semibold text-pb-ink hover:bg-pb-ink hover:text-pb-paper transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>View All</span>
            <ArrowRight className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Horizontal Row of Category Cards */}
      <div
        ref={scrollerRef}
        className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar pb-2 snap-x snap-mandatory scroll-smooth"
      >
        {BUYER_CATEGORY_LIST.map((cat) => (
          <CategoryCard
            key={cat.slug}
            category={cat}
            productCount={countsBySlug[cat.slug] || 0}
            onClick={() => onSelectCategory(cat.slug)}
            className="w-[180px] sm:w-[205px] lg:w-[218px] shrink-0 snap-start"
          />
        ))}
      </div>
    </section>
  );
}

export function CategoriesGridPage({
  countsBySlug,
  onBack,
  onSelectCategory,
  onSelectSubcategory,
}: {
  countsBySlug: Record<string, number>;
  onBack: () => void;
  onSelectCategory: (slug: string) => void;
  onSelectSubcategory: (slug: string, sub: string) => void;
}) {
  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex w-fit items-center gap-1.5 rounded-full border border-pb-border bg-pb-paper px-3.5 py-1.5 text-xs font-semibold text-pb-ink hover:bg-pb-mist cursor-pointer"
      >
        <ArrowLeft className="size-3.5" />
        <span>Back to Marketplace</span>
      </button>

      <div>
        <p className="inline-flex items-center gap-2 rounded-full bg-pb-mist border border-pb-border px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-pb-ink-muted">
          <span aria-hidden="true" className="size-2 rounded-full bg-pb-zest" />
          10 Craft Categories
        </p>
        <h1 className="display-pb text-3xl sm:text-4xl text-pb-ink mt-3">
          All Craft Categories
        </h1>
        <p className="text-sm text-pb-ink-muted mt-2 max-w-xl">
          Browse verified Indian craft clusters by technique, material, or region. Pick any category or subcategory to filter live wholesale lots.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {BUYER_CATEGORY_LIST.map((cat) => (
          <div
            key={cat.slug}
            className="group flex flex-col overflow-hidden rounded-[20px] border border-pb-border bg-pb-paper shadow-card hover:shadow-float transition-all duration-300"
          >
            <button
              type="button"
              onClick={() => onSelectCategory(cat.slug)}
              className="relative aspect-[4/3] w-full overflow-hidden bg-pb-mist cursor-pointer"
            >
              <img
                src={cat.image}
                alt={cat.label}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute bottom-3 left-3 rounded-full bg-pb-paper/90 backdrop-blur-sm border border-pb-border px-3 py-1 text-[11px] font-semibold text-pb-ink">
                {countsBySlug[cat.slug] || 0} lots
              </span>
            </button>

            <div className="flex flex-1 flex-col gap-3 p-4">
              <button
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                className="text-left cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-pb-ink">{cat.label}</h2>
                  <ArrowRight className="size-4 text-pb-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-pb-ink" />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-pb-ink-muted">
                  {cat.description}
                </p>
              </button>

              <div className="mt-auto flex flex-wrap gap-1.5 pt-2 border-t border-pb-border">
                {cat.subcategories.slice(0, 4).map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => onSelectSubcategory(cat.slug, sub)}
                    className="rounded-full bg-pb-mist hover:bg-pb-zest hover:text-[#0c1a3d] px-2.5 py-1 text-[11px] font-medium text-pb-ink-muted transition-colors cursor-pointer"
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CategoryCard({
  category,
  productCount,
  onClick,
  className = "",
}: {
  category: BuyerCategoryDef;
  productCount: number;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex flex-col overflow-hidden rounded-[20px] border border-pb-border bg-pb-paper text-left shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-pb-ink/30 hover:shadow-float cursor-pointer ${className}`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-pb-mist">
        <img
          src={category.image}
          alt={category.label}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="flex items-center justify-between gap-2 p-3.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-pb-ink">{category.label}</p>
          <p className="text-[11px] font-medium text-pb-ink-muted mt-0.5">
            {productCount > 0 ? `${productCount} ${productCount === 1 ? "lot" : "lots"}` : "Explore"}
          </p>
        </div>
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-pb-mist text-pb-ink transition-colors group-hover:bg-pb-zest group-hover:text-[#0c1a3d]">
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </button>
  );
}
