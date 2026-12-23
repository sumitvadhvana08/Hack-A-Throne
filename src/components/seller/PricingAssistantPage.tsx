import { useEffect, useState } from "react";
import { Calculator, Check, Loader2, TrendingUp } from "lucide-react";
import { api } from "../../lib/api.ts";
import type { CraftCategory, LanguageCode, PricingResponse, Product } from "../../types/index.ts";
import { VoiceButton } from "../VoiceButton.tsx";
import { SELLER_I18N } from "./sellerI18n.ts";

type ExtendedPricing = PricingResponse & {
  manufacturingCost?: number;
  estimatedProfit?: number;
  wholesalePrice?: number;
  desiredMarginPct?: number;
  moq?: number;
  costPlusPrice?: number;
  marketAnchorPrice?: number;
};

export function PricingAssistantPage({
  products,
  language,
  offlineMode,
  onProductUpdated,
}: {
  products: Product[];
  language: LanguageCode;
  offlineMode: boolean;
  onProductUpdated: (p: Product) => void;
}) {
  const s = SELLER_I18N[language];
  const pr = s.pricing;

  const [selectedId, setSelectedId] = useState(products[0]?.id || "");
  const activeProduct = products.find((p) => p.id === selectedId);

  const [category, setCategory] = useState<CraftCategory>(activeProduct?.category || "pottery");
  const [rawMaterialCost, setRawMaterialCost] = useState(activeProduct?.rawMaterialCost || 250);
  const [laborHours, setLaborHours] = useState(activeProduct?.laborHours || 8);
  const [hourlyRate, setHourlyRate] = useState(activeProduct?.hourlyLaborRate || 65);
  const [manufacturingCost, setManufacturingCost] = useState(activeProduct?.manufacturingCost || 80);
  const [packagingCost, setPackagingCost] = useState(activeProduct?.packagingCost || 60);
  const [transportCost, setTransportCost] = useState(activeProduct?.transportCost || 50);
  const [desiredMarginPct, setDesiredMarginPct] = useState(35);
  const [moq, setMoq] = useState(activeProduct?.moq || 5);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ExtendedPricing | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [editablePrice, setEditablePrice] = useState(activeProduct?.price || 1200);
  const [editableWholesale, setEditableWholesale] = useState(
    activeProduct?.wholesalePrice || Math.round((activeProduct?.price || 1200) * 0.9)
  );

  useEffect(() => {
    if (!selectedId && products[0]?.id) {
      loadProduct(products[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products]);

  function loadProduct(id: string) {
    setSelectedId(id);
    setSavedToast(false);
    setErrorMsg(null);
    const p = products.find((item) => item.id === id);
    if (p) {
      setCategory(p.category);
      setRawMaterialCost(p.rawMaterialCost || 0);
      setLaborHours(p.laborHours || 1);
      setHourlyRate(p.hourlyLaborRate || 60);
      setManufacturingCost(p.manufacturingCost || 0);
      setPackagingCost(p.packagingCost || 0);
      setTransportCost(p.transportCost || 0);
      setMoq(p.moq || 1);
      setEditablePrice(p.price);
      setEditableWholesale(p.wholesalePrice || Math.round(p.price * 0.9));
      setResult(null);
    } else {
      setResult(null);
    }
  }

  const laborTotal = Math.round(laborHours * hourlyRate);
  const totalProductionCost =
    Math.max(0, rawMaterialCost) +
    Math.max(0, laborTotal) +
    Math.max(0, manufacturingCost) +
    Math.max(0, packagingCost) +
    Math.max(0, transportCost);

  async function calculate() {
    setErrorMsg(null);
    setSavedToast(false);
    if (
      rawMaterialCost < 0 ||
      laborHours < 0 ||
      hourlyRate < 0 ||
      manufacturingCost < 0 ||
      packagingCost < 0 ||
      transportCost < 0
    ) {
      setErrorMsg(pr.validationPositive);
      return;
    }

    setLoading(true);
    try {
      const { pricing } = await api.suggestPrice({
        title: activeProduct?.titleEn || `${category} handicraft`,
        description: activeProduct?.descriptionEn || "",
        category,
        materials: activeProduct?.materials || [category],
        rawMaterialCost,
        laborHours,
        hourlyLaborRate: hourlyRate,
        manufacturingCost,
        packagingCost,
        transportCost,
        desiredMarginPct,
        moq,
        language,
      });
      setResult(pricing);
      setEditablePrice(pricing.suggestedPrice);
      setEditableWholesale(
        pricing.wholesalePrice ?? Math.round((pricing.suggestedPrice * 0.9) / 10) * 10
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : s.common.errorGeneric);
    } finally {
      setLoading(false);
    }
  }

  async function savePrice() {
    if (!activeProduct) return;
    setErrorMsg(null);
    setSavedToast(false);
    if (editablePrice <= 0) {
      setErrorMsg(s.products.validationPricePositive);
      return;
    }
    try {
      const { product: updated } = await api.updateProduct(activeProduct.id, {
        price: Math.round(editablePrice),
        wholesalePrice: Math.round(editableWholesale),
        rawMaterialCost,
        laborHours,
        hourlyLaborRate: hourlyRate,
        manufacturingCost,
        packagingCost,
        transportCost,
        moq,
        suggestedPrice: result?.suggestedPrice ?? Math.round(editablePrice),
        priceRangeMin: result?.fairRangeMin ?? activeProduct.priceRangeMin,
        priceRangeMax: result?.fairRangeMax ?? activeProduct.priceRangeMax,
        pricingReason: result?.reasonText,
      });
      onProductUpdated(updated);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 3000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : s.common.errorGeneric);
    }
  }

  const effectiveProfit = Math.max(0, editablePrice - totalProductionCost);
  const effectiveMarginPct =
    editablePrice > 0 ? Math.round((effectiveProfit / editablePrice) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 max-w-2xl">
        <span className="seller-badge seller-badge-info">{pr.eyebrow}</span>
        <h1 className="seller-display text-2xl sm:text-3xl seller-heading">{pr.title}</h1>
        <p className="text-sm seller-muted leading-relaxed">{pr.subtitle}</p>
      </div>

      {errorMsg && (
        <div className="seller-alert-danger rounded-2xl px-4 py-3 text-xs flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="underline font-semibold cursor-pointer">
            {s.common.dismiss}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: All 8 Transparent Cost Inputs */}
        <div className="lg:col-span-6 seller-card p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold seller-muted">{pr.selectProduct}</span>
              <select
                value={selectedId}
                onChange={(e) => loadProduct(e.target.value)}
                className="seller-select w-full min-h-[44px] px-3 text-sm"
              >
                <option value="">{pr.manualEntryOption}</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {language === "hi" ? p.titleHi : p.titleEn} (₹{p.price.toLocaleString("en-IN")})
                  </option>
                ))}
              </select>
            </label>

            {!activeProduct && (
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs font-semibold seller-muted">{s.profile.craftSpecialisation}</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CraftCategory)}
                  className="seller-select w-full min-h-[44px] px-3 text-sm"
                >
                  {(Object.keys(s.categories) as CraftCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {s.categories[cat]}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumField label={pr.rawMaterialCost} value={rawMaterialCost} onChange={setRawMaterialCost} />
            <NumField label={pr.laborHours} value={laborHours} onChange={setLaborHours} />
            <NumField label={pr.hourlyRate} value={hourlyRate} onChange={setHourlyRate} />
            <NumField label={pr.manufacturingExpenses} value={manufacturingCost} onChange={setManufacturingCost} />
            <NumField label={pr.packagingCost} value={packagingCost} onChange={setPackagingCost} />
            <NumField label={pr.transportCost} value={transportCost} onChange={setTransportCost} />
            <NumField label={pr.desiredProfitMargin} value={desiredMarginPct} max={150} onChange={setDesiredMarginPct} />
            <NumField label={pr.minOrderQty} value={moq} min={1} onChange={setMoq} />
          </div>

          <div className="seller-surface-capsule px-5 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="seller-icon-circle seller-icon-circle-info">
                <Calculator className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium seller-muted truncate">{pr.totalProductionCost}</p>
                <p className="text-[11px] seller-muted tabular-nums truncate">
                  {pr.laborShort}: ₹{laborTotal.toLocaleString("en-IN")} ({laborHours} × ₹{hourlyRate})
                </p>
              </div>
            </div>
            <span className="font-mono text-2xl font-bold seller-heading tabular-nums shrink-0">
              ₹{totalProductionCost.toLocaleString("en-IN")}
            </span>
          </div>

          <button
            type="button"
            onClick={calculate}
            disabled={loading}
            className="seller-btn-primary w-full min-h-[50px] rounded-full text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calculator className="w-4 h-4" />}
            <span>{loading ? pr.calculating : pr.calculateBtn}</span>
          </button>
        </div>

        {/* Right: Transparent Results & Editable Final Price */}
        <div className="lg:col-span-6 space-y-5">
          <div className="seller-card p-5 sm:p-6 space-y-5">
            {result ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="seller-badge seller-badge-neutral mb-2">
                      {s.common.illustrativeTag}
                    </span>
                    <p className="text-xs font-semibold seller-muted">{pr.suggestedSellingPrice}</p>
                    <p className="font-mono text-4xl font-bold seller-heading tabular-nums mt-0.5">
                      ₹{result.suggestedPrice.toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs seller-muted mt-1 tabular-nums">
                      {pr.fairRange}: ₹{result.fairRangeMin.toLocaleString("en-IN")} – ₹{result.fairRangeMax.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <VoiceButton
                    text={result.reasonText}
                    language={language}
                    offline={offlineMode}
                    compact
                    label={s.common.listen}
                  />
                </div>

                {/* Key Price Metrics Grid */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="seller-surface-pebble p-3.5 text-center">
                    <p className="text-[11px] seller-muted">{pr.wholesalePrice}</p>
                    <p className="font-mono text-base font-bold seller-heading tabular-nums mt-0.5">
                      ₹{(result.wholesalePrice ?? Math.round(result.suggestedPrice * 0.9)).toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="seller-surface-pebble p-3.5 text-center">
                    <p className="text-[11px] seller-muted">{pr.estimatedProfit}</p>
                    <p className="font-mono text-base font-bold tabular-nums mt-0.5" style={{ color: "var(--seller-success)" }}>
                      ₹{(result.estimatedProfit ?? result.breakdown.fairMargin).toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="seller-surface-pebble p-3.5 text-center">
                    <p className="text-[11px] seller-muted">{pr.profitMargin}</p>
                    <p className="font-mono text-base font-bold seller-heading tabular-nums mt-0.5">
                      {result.marginPct}%
                    </p>
                  </div>
                </div>

                {/* Explanation */}
                <div className="seller-card-sub p-4 space-y-1.5">
                  <p className="text-xs font-bold seller-heading flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5" />
                    {pr.explanationTitle}
                  </p>
                  <p className="text-xs seller-heading leading-relaxed">{result.reasonText}</p>
                </div>

                {/* Cost Breakdown Proportional Bar */}
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold seller-muted">{pr.costBreakdownTitle}</p>
                  <div className="h-3.5 rounded-full overflow-hidden flex border seller-divider">
                    <div
                      className="bg-[#477fe8]"
                      style={{ width: `${(result.breakdown.rawMaterial / Math.max(1, result.suggestedPrice)) * 100}%` }}
                    />
                    <div
                      className="bg-[#6ea8ff]"
                      style={{ width: `${(result.breakdown.labor / Math.max(1, result.suggestedPrice)) * 100}%` }}
                    />
                    <div
                      className="bg-[#ff7a2f]"
                      style={{ width: `${((result.manufacturingCost || 0) / Math.max(1, result.suggestedPrice)) * 100}%` }}
                    />
                    <div
                      className="bg-[#fbbf24]"
                      style={{ width: `${((result.breakdown.packaging + result.breakdown.transport) / Math.max(1, result.suggestedPrice)) * 100}%` }}
                    />
                    <div
                      className="bg-[#10b981]"
                      style={{ width: `${(result.breakdown.fairMargin / Math.max(1, result.suggestedPrice)) * 100}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] tabular-nums">
                    <div>
                      <span className="seller-muted block">{pr.materialShort}</span>
                      <strong className="font-mono seller-heading">₹{result.breakdown.rawMaterial}</strong>
                    </div>
                    <div>
                      <span className="seller-muted block">{pr.laborShort}</span>
                      <strong className="font-mono seller-heading">₹{result.breakdown.labor}</strong>
                    </div>
                    <div>
                      <span className="seller-muted block">{pr.mfgShort}</span>
                      <strong className="font-mono seller-heading">₹{result.manufacturingCost || 0}</strong>
                    </div>
                    <div>
                      <span className="seller-muted block">{pr.packShipShort}</span>
                      <strong className="font-mono seller-heading">₹{result.breakdown.packaging + result.breakdown.transport}</strong>
                    </div>
                    <div>
                      <span className="block" style={{ color: "var(--seller-success)" }}>{pr.profitShort}</span>
                      <strong className="font-mono" style={{ color: "var(--seller-success)" }}>₹{result.breakdown.fairMargin}</strong>
                    </div>
                  </div>
                </div>

                {/* Bulk Discount Tiers */}
                <div className="pt-3 border-t seller-divider space-y-2">
                  <p className="text-xs font-semibold seller-muted">{pr.bulkTitle}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {result.bulkTiers.map((tier) => (
                      <div key={tier.minQty} className="seller-card-sub p-3 text-center">
                        <p className="text-[11px] seller-muted">{tier.minQty}+ {s.common.units}</p>
                        <p className="font-mono text-sm font-bold seller-heading tabular-nums">
                          ₹{tier.unitPrice.toLocaleString("en-IN")}
                        </p>
                        <span className="seller-badge seller-badge-success mt-1">
                          -{tier.discountPct}% {pr.bulkDiscountOff}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Reference Comparables */}
                <div className="pt-3 border-t seller-divider space-y-2">
                  <p className="text-[11px] font-semibold seller-muted">
                    {pr.comparablesTitle} ({s.categories[category]} · {s.common.illustrativeTag})
                  </p>
                  {result.comparables.length === 0 ? (
                    <p className="text-xs seller-muted">{pr.noComparables}</p>
                  ) : (
                    result.comparables.map((c) => (
                      <div key={c.id} className="flex items-center justify-between text-xs py-1.5 border-b last:border-0 seller-divider">
                        <span className="seller-heading truncate pr-2">
                          {c.title} · <span className="seller-muted">{c.origin}</span>
                        </span>
                        <span className="font-mono tabular-nums seller-heading shrink-0">
                          ₹{c.price.toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <div className="py-14 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl seller-card-sub mx-auto flex items-center justify-center">
                  <Calculator className="w-6 h-6 seller-muted" />
                </div>
                <p className="text-sm font-bold seller-heading">{pr.readyTitle}</p>
                <p className="text-xs seller-muted max-w-xs mx-auto leading-relaxed">{pr.readyDesc}</p>
              </div>
            )}
          </div>

          {/* Editable Final Price Card */}
          {activeProduct && (
            <div className="seller-card p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold seller-muted">{pr.finalPriceLabel}</span>
                  <input
                    type="number"
                    min={1}
                    value={editablePrice}
                    onChange={(e) => setEditablePrice(Math.max(0, Number(e.target.value)))}
                    className="seller-input w-full min-h-[46px] px-3 font-mono text-lg font-bold tabular-nums"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold seller-muted">{pr.finalWholesaleLabel}</span>
                  <input
                    type="number"
                    min={1}
                    value={editableWholesale}
                    onChange={(e) => setEditableWholesale(Math.max(0, Number(e.target.value)))}
                    className="seller-input w-full min-h-[46px] px-3 font-mono text-lg font-bold tabular-nums"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="seller-muted tabular-nums">
                  {pr.estimatedProfit}:{" "}
                  <strong className="font-mono" style={{ color: "var(--seller-success)" }}>
                    ₹{effectiveProfit.toLocaleString("en-IN")} ({effectiveMarginPct}%)
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={savePrice}
                  className="seller-btn-ink min-h-[44px] px-5 rounded-full text-sm flex items-center gap-2 cursor-pointer"
                >
                  {savedToast ? <Check className="w-4 h-4" /> : null}
                  <span>{savedToast ? pr.savedPriceMsg : pr.savePriceBtn}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NumField({
  label,
  value,
  min = 0,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="space-y-1.5">
      <span className="text-xs font-medium seller-muted block">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Math.max(min, Number(e.target.value) || 0))}
        className="seller-input w-full min-h-[44px] px-3 font-mono text-sm tabular-nums"
      />
    </label>
  );
}
