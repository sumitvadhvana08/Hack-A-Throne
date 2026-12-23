import { useEffect, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { PillButton } from "../landing/PalletUI.tsx";

export interface FilterValues {
  stateFilter: string;
  artisanFilter: string;
  maxPrice: number;
  maxMoq: number;
  onlyInStock: boolean;
}

interface FilterSidebarProps {
  open: boolean;
  onClose: () => void;
  values: FilterValues;
  availableStates: string[];
  availableArtisans: string[];
  onApply: (next: FilterValues) => void;
  onReset: () => void;
}

export function FilterSidebar({
  open,
  onClose,
  values,
  availableStates,
  availableArtisans,
  onApply,
  onReset,
}: FilterSidebarProps) {
  const [draft, setDraft] = useState<FilterValues>(values);

  // Sync draft state whenever sidebar opens
  useEffect(() => {
    if (open) {
      setDraft(values);
    }
  }, [open, values]);

  // Lock body scroll & close on Escape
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

  const handleApply = () => {
    onApply(draft);
    onClose();
  };

  const handleReset = () => {
    const defaults: FilterValues = {
      stateFilter: "all",
      artisanFilter: "all",
      maxPrice: 25000,
      maxMoq: 100,
      onlyInStock: false,
    };
    setDraft(defaults);
    onReset();
  };

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-300 ${
        open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
      aria-hidden={!open}
    >
      {/* Blurred Overlay */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#0c1a3d]/45 backdrop-blur-md"
      />

      {/* Left Slide-Over Sidebar */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Filter products"
        className={`relative flex h-full w-[320px] max-w-[88vw] flex-col rounded-r-3xl bg-pb-paper text-pb-ink shadow-float transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Navy Header */}
        <div className="flex items-center justify-between gap-3 rounded-tr-3xl bg-[#0c1a3d] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="size-4 text-pb-zest" />
            <span className="text-base font-bold tracking-tight">Filters</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="grid size-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Scrollable Filter Controls */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* State */}
          <div className="space-y-2">
            <label
              htmlFor="filter-state"
              className="block text-xs font-bold uppercase tracking-wider text-pb-ink-muted"
            >
              State / Region
            </label>
            <select
              id="filter-state"
              value={draft.stateFilter}
              onChange={(e) =>
                setDraft((d) => ({ ...d, stateFilter: e.target.value }))
              }
              className="h-11 w-full rounded-full border border-pb-border bg-pb-mist/60 px-4 text-sm font-medium text-pb-ink focus:border-pb-ink focus:bg-pb-paper focus:outline-none cursor-pointer"
            >
              <option value="all">All States</option>
              {availableStates.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <hr className="border-pb-border" />

          {/* Artisan */}
          <div className="space-y-2">
            <label
              htmlFor="filter-artisan"
              className="block text-xs font-bold uppercase tracking-wider text-pb-ink-muted"
            >
              Artisan / Cluster
            </label>
            <select
              id="filter-artisan"
              value={draft.artisanFilter}
              onChange={(e) =>
                setDraft((d) => ({ ...d, artisanFilter: e.target.value }))
              }
              className="h-11 w-full rounded-full border border-pb-border bg-pb-mist/60 px-4 text-sm font-medium text-pb-ink focus:border-pb-ink focus:bg-pb-paper focus:outline-none cursor-pointer"
            >
              <option value="all">All Artisans</option>
              {availableArtisans.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <hr className="border-pb-border" />

          {/* Max Price */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-pb-ink-muted">
                Max Price / Unit
              </span>
              <span className="font-mono text-sm font-bold text-pb-ink">
                ₹{draft.maxPrice.toLocaleString("en-IN")}
              </span>
            </div>
            <input
              type="range"
              min={500}
              max={25000}
              step={500}
              value={draft.maxPrice}
              onChange={(e) =>
                setDraft((d) => ({ ...d, maxPrice: Number(e.target.value) }))
              }
              className="w-full accent-[#0c1a3d] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-pb-ink-muted">
              <span>₹500</span>
              <span>₹25,000</span>
            </div>
          </div>

          <hr className="border-pb-border" />

          {/* Max MOQ */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-pb-ink-muted">
                Maximum MOQ
              </span>
              <span className="font-mono text-sm font-bold text-pb-ink">
                ≤ {draft.maxMoq} pcs
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={100}
              step={1}
              value={draft.maxMoq}
              onChange={(e) =>
                setDraft((d) => ({ ...d, maxMoq: Number(e.target.value) }))
              }
              className="w-full accent-[#0c1a3d] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-pb-ink-muted">
              <span>3 pcs</span>
              <span>100 pcs</span>
            </div>
          </div>

          <hr className="border-pb-border" />

          {/* Availability */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-pb-ink">In stock only</p>
              <p className="text-xs text-pb-ink-muted">Hide sold-out lots</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.onlyInStock}
              onClick={() =>
                setDraft((d) => ({ ...d, onlyInStock: !d.onlyInStock }))
              }
              className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer ${
                draft.onlyInStock ? "bg-pb-zest" : "bg-pb-border"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-xs transition-transform ${
                  draft.onlyInStock ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Sticky Footer Actions */}
        <div className="flex items-center gap-2.5 border-t border-pb-border bg-pb-paper px-5 py-4 rounded-br-3xl">
          <button
            type="button"
            onClick={handleReset}
            className="h-10 px-4 rounded-full border border-pb-border bg-pb-mist/60 text-xs font-semibold text-pb-ink hover:bg-pb-mist transition-colors cursor-pointer"
          >
            Reset
          </button>
          <PillButton
            variant="zest"
            size="sm"
            className="flex-1 justify-between"
            onClick={handleApply}
          >
            Apply Filters
          </PillButton>
        </div>
      </aside>
    </div>
  );
}
