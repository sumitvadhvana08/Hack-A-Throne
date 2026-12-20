import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { api } from "../../lib/api.ts";
import { TRANSLATIONS } from "../../i18n/translations.ts";
import type { CraftCategory, LanguageCode, PricingResponse, Product } from "../../types/index.ts";
import { VoiceButton } from "../VoiceButton.tsx";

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
  const t = TRANSLATIONS[language];
  const [selectedId, setSelectedId] = useState(products[0]?.id || "");
  const activeProduct = products.find((p) => p.id === selectedId) || products[0];

  const [category, setCategory] = useState<CraftCategory>(activeProduct?.category || "pottery");
  const [rawMaterialCost, setRawMaterialCost] = useState(activeProduct?.rawMaterialCost || 180);
  const [laborHours, setLaborHours] = useState(activeProduct?.laborHours || 6);
  const [hourlyRate, setHourlyRate] = useState(activeProduct?.hourlyLaborRate || 60);
  const [packagingCost, setPackagingCost] = useState(activeProduct?.packagingCost || 50);
  const [transportCost, setTransportCost] = useState(activeProduct?.transportCost || 40);
  const [desiredMarginPct, setDesiredMarginPct] = useState(35);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PricingResponse | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [editablePrice, setEditablePrice] = useState(activeProduct?.price || 500);

  function loadProduct(id: string) {
    setSelectedId(id);
    const p = products.find((item) => item.id === id);
    if (p) {
      setCategory(p.category);
      setRawMaterialCost(p.rawMaterialCost);
      setLaborHours(p.laborHours);
      setHourlyRate(p.hourlyLaborRate);
      setPackagingCost(p.packagingCost);
      setTransportCost(p.transportCost || 40);
      setEditablePrice(p.price);
      setResult(null);
      setSavedToast(false);
    }
  }

  async function calculate() {
    setLoading(true);
    setSavedToast(false);
    try {
      const { pricing } = await api.suggestPrice({
        title: activeProduct?.titleEn || `${category} craft`,
        description: activeProduct?.descriptionEn || "",
        category,
        materials: activeProduct?.materials || [category],
        rawMaterialCost,
        laborHours,
        hourlyLaborRate: hourlyRate,
        packagingCost,
        transportCost,
        desiredMarginPct,
        language,
      });
      setResult(pricing);
      setEditablePrice(pricing.suggestedPrice);
    } finally {
      setLoading(false);
    }
  }

  async function savePrice() {
    if (!activeProduct) return;
    const { product: updated } = await api.updateProduct(activeProduct.id, {
      price: editablePrice,
      rawMaterialCost,
      laborHours,
      hourlyLaborRate: hourlyRate,
      packagingCost,
      transportCost,
    });
    onProductUpdated(updated);
    setSavedToast(true);
  }

  const baseCost = rawMaterialCost + laborHours * hourlyRate + packagingCost + transportCost;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">Transparent Pricing Intelligence</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink">AI Pricing Assistant</h1>
        <p className="text-sm text-ink-muted">
          Protect your living wage by combining exact material and labor costs with illustrative reference ranges.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 soft-card p-6 space-y-5">
          {products.length > 0 && (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink-muted">Select Product to Price</span>
              <select
                value={selectedId}
                onChange={(e) => loadProduct(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-hairline bg-canvas text-sm text-ink"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.titleEn} (Current ₹{p.price.toLocaleString("en-IN")})
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="grid grid-cols-2 gap-4">
            <NumField label="Raw Material (₹)" value={rawMaterialCost} onChange={setRawMaterialCost} />
            <NumField label="Production Time (hrs)" value={laborHours} onChange={setLaborHours} />
            <NumField label="Labor Rate / hr (₹)" value={hourlyRate} onChange={setHourlyRate} />
            <NumField label="Packaging Cost (₹)" value={packagingCost} onChange={setPackagingCost} />
            <NumField label="Transport Cost (₹)" value={transportCost} onChange={setTransportCost} />
            <NumField label="Target Margin (%)" value={desiredMarginPct} onChange={setDesiredMarginPct} />
          </div>

          <div className="p-4 rounded-xl bg-canvas flex items-center justify-between text-sm">
            <span className="text-ink-muted font-medium">Total Production Cost</span>
            <span className="font-mono text-lg font-bold text-ink tabular-nums">
              ₹{baseCost.toLocaleString("en-IN")}
            </span>
          </div>

          <button
            type="button"
            onClick={calculate}
            disabled={loading}
            className="w-full min-h-[48px] rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-hover flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Calculate Fair Price &amp; Bulk Tiers</span>
          </button>
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="soft-card p-6 space-y-5">
            {result ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-brand">Suggested Selling Price (Illustrative)</p>
                    <p className="font-mono text-4xl font-bold text-ink tabular-nums mt-1">
                      ₹{result.suggestedPrice.toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-ink-muted mt-1 tabular-nums">
                      Range ₹{result.fairRangeMin.toLocaleString("en-IN")} – ₹{result.fairRangeMax.toLocaleString("en-IN")} · Margin {result.marginPct}%
                    </p>
                  </div>
                  <VoiceButton text={result.reasonText} language={language} offline={offlineMode} compact />
                </div>

                <p className="text-sm text-ink leading-relaxed">{result.reasonText}</p>

                {/* Visual proportional cost breakdown */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-ink-muted">Visual Pricing Breakdown</p>
                  <div className="h-3.5 rounded-full overflow-hidden flex bg-panel">
                    <div className="bg-brand" style={{ width: `${(result.breakdown.rawMaterial / result.suggestedPrice) * 100}%` }} />
                    <div className="bg-blue-300" style={{ width: `${(result.breakdown.labor / result.suggestedPrice) * 100}%` }} />
                    <div className="bg-amber-300" style={{ width: `${((result.breakdown.packaging + result.breakdown.transport) / result.suggestedPrice) * 100}%` }} />
                    <div className="bg-success" style={{ width: `${(result.breakdown.fairMargin / result.suggestedPrice) * 100}%` }} />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] tabular-nums">
                    <div><span className="text-ink-muted block">Material</span><strong className="font-mono">₹{result.breakdown.rawMaterial}</strong></div>
                    <div><span className="text-ink-muted block">Labour</span><strong className="font-mono">₹{result.breakdown.labor}</strong></div>
                    <div><span className="text-ink-muted block">Pack/Ship</span><strong className="font-mono">₹{result.breakdown.packaging + result.breakdown.transport}</strong></div>
                    <div><span className="text-success block">Est. Profit</span><strong className="font-mono text-success">₹{result.breakdown.fairMargin}</strong></div>
                  </div>
                </div>

                {/* Bulk pricing recommendations */}
                <div className="pt-3 border-t border-hairline space-y-2">
                  <p className="text-xs font-semibold text-ink-muted">Bulk Pricing Tiers (Illustrative)</p>
                  <div className="grid grid-cols-3 gap-2">
                    {result.bulkTiers.map((tier) => (
                      <div key={tier.minQty} className="p-3 rounded-xl bg-canvas text-center">
                        <p className="text-[11px] text-ink-muted">{tier.minQty}+ units</p>
                        <p className="font-mono text-sm font-bold text-ink tabular-nums">₹{tier.unitPrice}</p>
                        <p className="text-[10px] text-success font-semibold">-{tier.discountPct}%</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-hairline space-y-1.5">
                  <p className="text-[11px] font-semibold text-ink-muted">
                    Illustrative Comparables ({t.categories[category]} · Simulated Seed Data)
                  </p>
                  {result.comparables.map((c) => (
                    <div key={c.id} className="flex justify-between text-xs py-1">
                      <span className="text-ink truncate pr-2">{c.title} · {c.origin}</span>
                      <span className="font-mono tabular-nums shrink-0">₹{c.price.toLocaleString("en-IN")}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="py-12 text-center space-y-2">
                <p className="text-sm font-semibold text-ink">Ready to compute transparent pricing</p>
                <p className="text-xs text-ink-muted max-w-xs mx-auto">
                  All estimates are clearly labeled as illustrative and never replace the artisan&apos;s final decision.
                </p>
              </div>
            )}
          </div>

          {activeProduct && (
            <div className="soft-card p-5 flex flex-col sm:flex-row sm:items-end gap-3">
              <label className="flex-1 space-y-1">
                <span className="text-xs font-semibold text-ink-muted">Final Selling Price (₹)</span>
                <input
                  type="number"
                  value={editablePrice}
                  onChange={(e) => setEditablePrice(Math.max(10, Number(e.target.value)))}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-hairline font-mono text-lg font-bold tabular-nums"
                />
              </label>
              <button
                type="button"
                onClick={savePrice}
                className="min-h-[44px] px-5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-brand cursor-pointer flex items-center justify-center gap-1.5"
              >
                {savedToast ? <Check className="w-4 h-4" /> : null}
                <span>{savedToast ? "Saved" : "Save Price"}</span>
              </button>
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
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="space-y-1">
      <span className="text-xs font-medium text-ink-muted">{label}</span>
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value)))}
        className="w-full min-h-[42px] px-3 rounded-xl border border-hairline bg-white font-mono text-sm tabular-nums"
      />
    </label>
  );
}
