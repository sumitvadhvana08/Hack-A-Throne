import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
  Package,
  ShieldCheck,
  ShoppingBag,
  Users,
} from "lucide-react";
import { api } from "../../lib/api.ts";
import type {
  AdminMetrics,
  Artisan,
  MarketplaceOrder,
  Product,
} from "../../types/index.ts";
import { ImageWithFallback } from "../ImageWithFallback.tsx";
import { BrandMark } from "../ui/BrandMark.tsx";
import { StatusLabel } from "../ui/SharedUI.tsx";

interface AdminConsoleProps {
  onNavigate: (path: string) => void;
  artisans: Artisan[];
  products: Product[];
  orders: MarketplaceOrder[];
  onArtisanUpdated: (artisan: Artisan) => void;
  onProductUpdated: (product: Product) => void;
}

export function AdminConsole({
  onNavigate,
  artisans,
  products,
  orders,
  onArtisanUpdated,
  onProductUpdated,
}: AdminConsoleProps) {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [tab, setTab] = useState<"overview" | "artisans" | "products" | "orders">("overview");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    api
      .getAdminMetrics()
      .then(setMetrics)
      .catch(() => setMetrics(null));
  }, [artisans, products, orders]);

  async function toggleVerify(artisan: Artisan) {
    setBusyId(artisan.id);
    try {
      const next = artisan.verifiedStatus === "verified" ? "pending" : "verified";
      const { artisan: updated } = await api.updateArtisan(artisan.id, {
        verifiedStatus: next,
        verifiedGI: next === "verified",
      });
      onArtisanUpdated(updated);
    } finally {
      setBusyId(null);
    }
  }

  async function togglePublish(product: Product) {
    setBusyId(product.id);
    try {
      const next = !product.published;
      const { product: updated } = await api.updateProduct(product.id, {
        published: next,
        moderated: true,
        status: next ? "published" : "draft",
      });
      onProductUpdated(updated);
    } finally {
      setBusyId(null);
    }
  }

  const maxRev = Math.max(
    1,
    ...(metrics?.clusterBreakdown.map((c) => c.revenue) || [1])
  );

  return (
    <div className="min-h-screen bg-bg text-ink">
      {/* Header */}
      <header className="sticky top-0 z-30 glass-panel border-b border-hairline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate("/")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <BrandMark className="w-7 h-7" />
              <div className="text-left leading-tight">
                <p className="text-sm font-bold text-ink">KalaSetu</p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-success">
                  Cluster Admin
                </p>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate("/seller/dashboard")}
              className="h-9 px-3 rounded-xl bg-white border border-hairline text-xs font-semibold text-ink cursor-pointer"
            >
              Seller App
            </button>
            <button
              type="button"
              onClick={() => onNavigate("/marketplace/explore")}
              className="h-9 px-3 rounded-xl bg-white border border-hairline text-xs font-semibold text-ink cursor-pointer"
            >
              Buyer App
            </button>
            <button
              type="button"
              onClick={() => onNavigate("/")}
              className="h-9 px-3 rounded-xl bg-ink text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Site</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">
              Demo Program Governance Console
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-ink mt-1">
              Cluster Oversight & Moderation
            </h1>
            <p className="text-xs text-ink-muted mt-1">
              {metrics?.simulatedNote ||
                "Metrics combine live local edits with clearly labeled simulated seed records."}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "overview", label: "Overview" },
                { id: "artisans", label: `Artisans (${artisans.length})` },
                { id: "products", label: `Listings (${products.length})` },
                { id: "orders", label: `Orders (${orders.length})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  tab === item.id
                    ? "bg-ink text-white"
                    : "bg-white border border-hairline text-ink-muted hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            icon={<Users className="w-4 h-4 text-brand" />}
            label="Verified Artisans"
            value={`${metrics?.verifiedArtisans ?? artisans.filter((a) => a.verifiedStatus === "verified").length} / ${artisans.length}`}
            hint="Demo verification"
          />
          <KpiCard
            icon={<Package className="w-4 h-4 text-success" />}
            label="Published Listings"
            value={String(products.filter((p) => p.published).length)}
            hint={`${products.length} total catalog`}
          />
          <KpiCard
            icon={<ShoppingBag className="w-4 h-4 text-brand" />}
            label="Active Orders"
            value={String(orders.length)}
            hint={`Est. monthly ${metrics?.estimatedMonthlyOrders ?? orders.length}`}
          />
          <KpiCard
            icon={<Mail className="w-4 h-4 text-success" />}
            label="Newsletter Signups"
            value={String(metrics?.newsletterSubscribers ?? 0)}
            hint="From landing page"
          />
        </div>

        {tab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 soft-card p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-ink">Cluster Revenue (Simulated)</h2>
                <span className="text-xs font-mono text-ink-muted">INR</span>
              </div>
              <div className="space-y-4">
                {(metrics?.clusterBreakdown || []).map((c) => (
                  <div key={c.cluster} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink">
                        {c.cluster}{" "}
                        <span className="font-normal text-ink-muted">· {c.state}</span>
                      </span>
                      <span className="font-mono font-semibold text-ink tabular-nums">
                        ₹{c.revenue.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-bg overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand transition-all duration-500"
                        style={{ width: `${Math.max(8, (c.revenue / maxRev) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-5 soft-card p-6 space-y-4">
              <h2 className="text-base font-bold text-ink">Category Mix</h2>
              <div className="space-y-3">
                {(metrics?.categoryBreakdown || []).map((row) => (
                  <div
                    key={row.category}
                    className="p-3.5 rounded-2xl bg-bg border border-hairline flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-ink capitalize">{row.category}</p>
                      <p className="text-ink-muted">{row.count} listings</p>
                    </div>
                    <div className="text-right">
                      <p className="text-ink-muted">Avg price</p>
                      <p className="font-mono font-bold text-ink tabular-nums">
                        ₹{row.avgPrice.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-3.5 rounded-2xl bg-brand-soft/60 border border-brand/20 text-xs text-ink">
                <strong>GeM-Ready Export:</strong> {metrics?.gemReadyListings ?? products.filter((p) => p.hsnCode).length} listings carry HSN codes and bilingual descriptions (simulated portal format).
              </div>
            </section>
          </div>
        )}

        {tab === "artisans" && (
          <div className="soft-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-bg border-b border-hairline text-xs text-ink-muted uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Artisan</th>
                  <th className="px-5 py-3.5">Cluster</th>
                  <th className="px-5 py-3.5">Craft</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {artisans.map((art) => (
                  <tr key={art.id} className="hover:bg-bg/50">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <ImageWithFallback
                          src={art.avatarUrl}
                          alt={art.name}
                          className="w-10 h-10 rounded-xl object-cover shrink-0"
                        />
                        <div>
                          <p className="font-semibold text-ink">{art.name}</p>
                          <p className="text-xs text-ink-muted">{art.phoneMasked}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-ink-muted">
                      {art.cluster}, {art.state}
                    </td>
                    <td className="px-5 py-4 text-xs capitalize text-ink">{art.craftFocus}</td>
                    <td className="px-5 py-4">
                      <StatusLabel status={art.verifiedStatus} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        disabled={busyId === art.id}
                        onClick={() => toggleVerify(art)}
                        className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                          art.verifiedStatus === "verified"
                            ? "bg-bg border border-hairline text-ink-muted"
                            : "bg-success text-white"
                        }`}
                      >
                        {art.verifiedStatus === "verified" ? (
                          <>
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Mark Pending</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve Demo</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "products" && (
          <div className="soft-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-bg border-b border-hairline text-xs text-ink-muted uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Artisan</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Visibility</th>
                  <th className="px-5 py-3.5 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-bg/50">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <ImageWithFallback
                          src={p.imageUrl}
                          alt={p.titleEn}
                          className="w-11 h-11 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-ink truncate max-w-[240px]">
                            {p.titleEn}
                          </p>
                          <p className="text-xs font-mono text-ink-muted">HSN {p.hsnCode}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-ink-muted">{p.artisanName}</td>
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-ink tabular-nums">
                      ₹{p.price.toLocaleString("en-IN")}
                    </td>
                    <td className="px-5 py-4">
                      <StatusLabel status={p.published ? "published" : "draft"} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => togglePublish(p)}
                        className="h-9 px-3.5 rounded-xl bg-white border border-hairline hover:bg-bg text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {p.published ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Hide</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Publish</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "orders" && (
          <div className="soft-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-bg border-b border-hairline text-xs text-ink-muted uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Order</th>
                  <th className="px-5 py-3.5">Buyer</th>
                  <th className="px-5 py-3.5">Artisan</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-bg/50">
                    <td className="px-5 py-4 font-mono text-xs font-bold text-brand">
                      {ord.orderNumber}
                    </td>
                    <td className="px-5 py-4 text-xs font-medium text-ink">
                      {ord.buyerOrganization}
                    </td>
                    <td className="px-5 py-4 text-xs text-ink-muted">{ord.artisanName}</td>
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-ink tabular-nums">
                      ₹{ord.totalAmount.toLocaleString("en-IN")}
                    </td>
                    <td className="px-5 py-4">
                      <StatusLabel status={ord.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="soft-card p-5 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-ink-muted">{label}</span>
        {icon}
      </div>
      <p className="text-2xl font-bold font-mono tabular-nums text-ink">{value}</p>
      <p className="text-[11px] text-ink-muted">{hint}</p>
    </div>
  );
}
