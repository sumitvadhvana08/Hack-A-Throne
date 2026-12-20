import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { LANGUAGES, TRANSLATIONS } from "../../i18n/translations.ts";
import { api } from "../../lib/api.ts";
import type {
  Artisan,
  BuyerProfile,
  CraftCategory,
  LanguageCode,
  UserRole,
} from "../../types/index.ts";
import { BrandMark } from "../ui/BrandMark.tsx";
import { VoiceButton } from "../VoiceButton.tsx";

interface AuthViewsProps {
  mode: "login" | "register" | "select-role" | "onboarding";
  language: LanguageCode;
  onSelectLanguage: (lang: LanguageCode) => void;
  selectedRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  activeArtisan: Artisan;
  buyerProfile: BuyerProfile;
  onArtisanAuthenticated: (artisan: Artisan) => void;
  onBuyerProfileUpdated: (profile: BuyerProfile) => void;
  onNavigate: (path: string) => void;
}

export function AuthViews({
  mode,
  language,
  onSelectLanguage,
  selectedRole,
  onSelectRole,
  activeArtisan,
  buyerProfile,
  onArtisanAuthenticated,
  onBuyerProfileUpdated,
  onNavigate,
}: AuthViewsProps) {
  const t = TRANSLATIONS[language];
  const [phone, setPhone] = useState("+91 98290 44120");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  // Onboarding fields
  const [onboardRole, setOnboardRole] = useState<"seller" | "buyer">(
    selectedRole === "buyer" ? "buyer" : "seller"
  );
  const [craftFocus, setCraftFocus] = useState<CraftCategory>(activeArtisan.craftFocus);
  const [cluster, setCluster] = useState(activeArtisan.cluster);
  const [bizName, setBizName] = useState(buyerProfile.businessName);
  const [bizLocation, setBizLocation] = useState(buyerProfile.location);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);
    setLoading(true);
    try {
      const res = await api.otpDemo(phone, language);
      onArtisanAuthenticated(res.artisan);
      setOtpSent(true);
      setOtpCode(res.demoOtp);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Could not send demo OTP.");
    } finally {
      setLoading(false);
    }
  }

  function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (otpCode.trim() !== "1234") {
      setErrMsg("This is a simulated OTP flow. Enter demo code 1234 to continue.");
      return;
    }
    setErrMsg(null);
    if (mode === "register") {
      onNavigate("/select-role");
    } else if (selectedRole === "buyer") {
      onNavigate("/buyer/dashboard");
    } else if (selectedRole === "admin") {
      onNavigate("/admin");
    } else {
      onNavigate("/seller/dashboard");
    }
  }

  async function handleCompleteOnboarding() {
    setLoading(true);
    setErrMsg(null);
    try {
      if (onboardRole === "seller") {
        const { artisan } = await api.updateArtisan(activeArtisan.id, {
          preferredLanguage: language,
          craftFocus,
          cluster,
        });
        onArtisanAuthenticated(artisan);
        onSelectRole("seller");
        onNavigate("/seller/dashboard");
      } else {
        const { buyerProfile: updated } = await api.updateBuyerProfile({
          businessName: bizName,
          location: bizLocation,
        });
        onBuyerProfileUpdated(updated);
        onSelectRole("buyer");
        onNavigate("/buyer/dashboard");
      }
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Could not save onboarding.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-bg hero-radial-glow flex flex-col">
      <header className="max-w-5xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate("/")}
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <BrandMark className="w-7 h-7" />
          <span className="font-bold text-ink tracking-tight">KalaSetu</span>
        </button>

        <div className="flex items-center gap-2">
          <select
            value={language}
            onChange={(e) => onSelectLanguage(e.target.value as LanguageCode)}
            aria-label="Language"
            className="h-9 px-2.5 rounded-xl bg-white border border-hairline text-xs font-semibold text-ink cursor-pointer"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nativeLabel}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="h-9 px-3 rounded-xl bg-white border border-hairline text-xs font-semibold text-ink inline-flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        {(mode === "login" || mode === "register") && (
          <div className="w-full max-w-md soft-card p-6 sm:p-8 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                Simulated OTP Demo · Code 1234
              </p>
              <h1 className="text-2xl font-bold text-ink">
                {mode === "register" ? "Create your KalaSetu account" : "Sign in to KalaSetu"}
              </h1>
              <p className="text-xs text-ink-muted">
                No real SMS is sent. Use any mobile number and demo OTP{" "}
                <strong className="font-mono text-ink">1234</strong> to jump into the workspaces.
              </p>
            </div>

            {errMsg && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {errMsg}
              </div>
            )}

            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <label className="block space-y-1.5 text-xs font-semibold text-ink-muted">
                  <span>Preferred Language</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {LANGUAGES.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => onSelectLanguage(l.code)}
                        className={`h-10 rounded-xl text-xs font-semibold border cursor-pointer ${
                          language === l.code
                            ? "bg-brand-soft border-brand text-brand"
                            : "bg-bg border-hairline text-ink"
                        }`}
                      >
                        {l.nativeLabel}
                      </button>
                    ))}
                  </div>
                </label>

                <label className="block space-y-1.5 text-xs font-semibold text-ink-muted">
                  <span>Mobile Number</span>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98290 44120"
                    className="w-full h-12 px-4 rounded-2xl bg-bg border border-hairline font-mono text-sm text-ink"
                  />
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-2xl bg-brand hover:bg-brand-hover text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {loading ? "Preparing demo OTP..." : "Send Demo OTP"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <label className="block space-y-1.5 text-xs font-semibold text-ink-muted">
                  <span>Enter Demo OTP (1234)</span>
                  <input
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="w-full h-12 px-4 rounded-2xl bg-bg border border-hairline font-mono text-lg tracking-widest text-center text-ink"
                  />
                </label>
                <button
                  type="submit"
                  className="w-full h-12 rounded-2xl bg-brand hover:bg-brand-hover text-white text-sm font-semibold cursor-pointer"
                >
                  Verify & Continue
                </button>
              </form>
            )}

            <div className="pt-4 border-t border-hairline flex flex-col gap-2 text-xs text-center">
              <button
                type="button"
                onClick={() => onNavigate("/select-role")}
                className="text-brand font-semibold hover:underline cursor-pointer"
              >
                Skip login and explore workspaces directly →
              </button>
              <button
                type="button"
                onClick={() => onNavigate(mode === "login" ? "/register" : "/login")}
                className="text-ink-muted hover:text-ink cursor-pointer"
              >
                {mode === "login"
                  ? "New to KalaSetu? Create account"
                  : "Already have an account? Sign in"}
              </button>
            </div>
          </div>
        )}

        {mode === "select-role" && (
          <div className="w-full max-w-4xl space-y-6">
            <div className="text-center space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                Choose Your Workspace
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold text-ink">
                How are you using KalaSetu today?
              </h1>
              <p className="text-sm text-ink-muted">
                All three views share the same live backend so actions taken in one reflect immediately in the others.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <RoleCard
                icon={<Store className="w-6 h-6 text-brand" />}
                title="Artisan / Seller"
                subtitle="Voice-first Studio"
                description="Snap photos, speak in your regional language, check fair pricing, and respond to B2B quotes."
                cta="Open Seller Workspace"
                onClick={() => {
                  onSelectRole("seller");
                  onNavigate("/onboarding");
                }}
                secondary="Direct to Dashboard"
                onSecondary={() => {
                  onSelectRole("seller");
                  onNavigate("/seller/dashboard");
                }}
              />
              <RoleCard
                icon={<Building2 className="w-6 h-6 text-success" />}
                title="Commercial Buyer"
                subtitle="B2B Sourcing Portal"
                description="Discover crafts with AI search, compare cluster MOQs, send bulk RFQs, and track orders."
                cta="Explore Marketplace"
                onClick={() => {
                  onSelectRole("buyer");
                  onNavigate("/buyer/explore");
                }}
                secondary="Buyer Onboarding"
                onSecondary={() => {
                  onSelectRole("buyer");
                  onNavigate("/onboarding");
                }}
              />
              <RoleCard
                icon={<ShieldCheck className="w-6 h-6 text-ink" />}
                title="Cluster Admin"
                subtitle="Program Console"
                description="Verify demo artisans, moderate published listings, review orders, and track cluster output."
                cta="Open Admin Console"
                onClick={() => {
                  onSelectRole("admin");
                  onNavigate("/admin");
                }}
              />
            </div>
          </div>
        )}

        {mode === "onboarding" && (
          <div className="w-full max-w-xl soft-card p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Guided Setup
                </p>
                <h1 className="text-2xl font-bold text-ink">
                  {onboardRole === "seller"
                    ? "Personalize your Artisan Studio"
                    : "Tell us what you source"}
                </h1>
              </div>
              <VoiceButton
                text={t.studio.welcomeVoiceText}
                language={language}
                compact
                label="Listen"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-bg border border-hairline">
              {(["seller", "buyer"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setOnboardRole(r)}
                  className={`h-10 rounded-xl text-xs font-semibold cursor-pointer ${
                    onboardRole === r ? "bg-white shadow-xs text-ink" : "text-ink-muted"
                  }`}
                >
                  {r === "seller" ? "Artisan / Seller" : "B2B Buyer"}
                </button>
              ))}
            </div>

            {onboardRole === "seller" ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-ink-muted">Your Language</p>
                  <div className="grid grid-cols-3 gap-2">
                    {LANGUAGES.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => onSelectLanguage(l.code)}
                        className={`h-10 rounded-xl text-xs font-semibold border cursor-pointer ${
                          language === l.code
                            ? "bg-brand-soft border-brand text-brand"
                            : "bg-bg border-hairline text-ink"
                        }`}
                      >
                        {l.nativeLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-ink-muted">Primary Craft</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(Object.keys(t.categories) as CraftCategory[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCraftFocus(c)}
                        className={`h-10 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                          craftFocus === c
                            ? "bg-ink border-ink text-white"
                            : "bg-bg border-hairline text-ink"
                        }`}
                      >
                        {t.categories[c]}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block space-y-1.5 text-xs font-semibold text-ink-muted">
                  <span>Craft Cluster / Town</span>
                  <input
                    value={cluster}
                    onChange={(e) => setCluster(e.target.value)}
                    className="w-full h-11 px-4 rounded-xl bg-bg border border-hairline text-sm text-ink font-normal"
                  />
                </label>
              </div>
            ) : (
              <div className="space-y-4">
                <label className="block space-y-1.5 text-xs font-semibold text-ink-muted">
                  <span>Business / Organization Name</span>
                  <input
                    value={bizName}
                    onChange={(e) => setBizName(e.target.value)}
                    className="w-full h-11 px-4 rounded-xl bg-bg border border-hairline text-sm text-ink font-normal"
                  />
                </label>
                <label className="block space-y-1.5 text-xs font-semibold text-ink-muted">
                  <span>Delivery City / State</span>
                  <input
                    value={bizLocation}
                    onChange={(e) => setBizLocation(e.target.value)}
                    className="w-full h-11 px-4 rounded-xl bg-bg border border-hairline text-sm text-ink font-normal"
                  />
                </label>
              </div>
            )}

            {errMsg && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {errMsg}
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleCompleteOnboarding}
              className="w-full h-12 rounded-2xl bg-brand hover:bg-brand-hover text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              <span>{loading ? "Saving..." : "Launch Workspace"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

function RoleCard({
  icon,
  title,
  subtitle,
  description,
  cta,
  onClick,
  secondary,
  onSecondary,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  description: string;
  cta: string;
  onClick: () => void;
  secondary?: string;
  onSecondary?: () => void;
}) {
  return (
    <div className="soft-card p-6 flex flex-col gap-4">
      <div className="w-12 h-12 rounded-2xl bg-bg border border-hairline flex items-center justify-center">
        {icon}
      </div>
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
          {subtitle}
        </p>
        <h2 className="text-xl font-bold text-ink">{title}</h2>
        <p className="text-xs text-ink-muted leading-relaxed">{description}</p>
      </div>
      <div className="mt-auto space-y-2 pt-2">
        <button
          type="button"
          onClick={onClick}
          className="w-full h-11 rounded-2xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold cursor-pointer"
        >
          {cta}
        </button>
        {secondary && onSecondary && (
          <button
            type="button"
            onClick={onSecondary}
            className="w-full h-10 rounded-xl border border-hairline bg-bg hover:bg-white text-xs font-semibold text-ink cursor-pointer"
          >
            {secondary}
          </button>
        )}
      </div>
    </div>
  );
}
