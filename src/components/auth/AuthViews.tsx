import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  Store,
  User,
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
import { CRAFT_IMAGES } from "../landing/landingData.ts";
import { PillButton } from "../landing/PalletUI.tsx";
import { BrandMark } from "../ui/BrandMark.tsx";
import { ThemeToggle, type ThemeMode } from "../ui/ThemeToggle.tsx";
import { VoiceButton } from "../VoiceButton.tsx";

interface AuthViewsProps {
  mode: "login" | "register" | "select-role" | "onboarding";
  initialRole?: "seller" | "buyer" | null;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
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

const DEMO_DEFAULTS = {
  seller: {
    name: "Meera Devi",
    email: "meera@varanasilooms.in",
    password: "esjbfjesbfkw@248924",
    detail: "Varanasi, Uttar Pradesh",
    detailLabel: "Craft cluster / town",
    detailPlaceholder: "e.g. Varanasi, Uttar Pradesh",
    workspaceLabel: "Artisan / Artist",
    shortLabel: "Artisan",
    badge: "Artisan Studio",
    headline: "Welcome back to your craft studio",
    signupHeadline: "Start selling your craft directly",
    blurb: "Catalog handmade pieces with voice-first AI, get fair pricing, and receive verified B2B orders.",
    image: CRAFT_IMAGES.silk,
    imageAlt: "Banarasi handloom silk craft",
    imageCaption: "Meera Devi · master weaver, Varanasi",
    accent: "bg-pb-zest text-[#0c1a3d]",
    stats: [
      { value: "40+", label: "Active clusters" },
      { value: "0%", label: "Middlemen fees" },
    ],
    destination: "/seller/dashboard",
  },
  buyer: {
    name: "Ananya Verma",
    email: "ananya@bazaarcollective.in",
    password: "password123",
    detail: "Bazaar Collective Sourcing",
    detailLabel: "Business / boutique name",
    detailPlaceholder: "e.g. Bazaar Collective Sourcing",
    workspaceLabel: "Buyer",
    shortLabel: "Buyer",
    badge: "Buyer Marketplace",
    headline: "Welcome back to sourcing",
    signupHeadline: "Create your buyer sourcing account",
    blurb: "Discover verified Indian artisan clusters, compare MOQs, request bulk quotes, and track orders.",
    image: CRAFT_IMAGES.pottery,
    imageAlt: "Jaipur blue pottery stoneware",
    imageCaption: "Ramesh Kumhar · master potter, Jaipur",
    accent: "bg-pb-tangerine text-[#0c1a3d]",
    stats: [
      { value: "1.2k+", label: "Verified crafts" },
      { value: "Direct", label: "Cluster sourcing" },
    ],
    destination: "/buyer/explore",
  },
} as const;

export function AuthViews({
  mode,
  initialRole = null,
  theme = "light",
  onToggleTheme,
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

  // Role selected for Login/Signup (defaults to initialRole if coming from a specific landing button)
  const [accountRole, setAccountRole] = useState<"seller" | "buyer">(
    initialRole || (selectedRole === "buyer" ? "buyer" : "seller")
  );
  const roleLockedFromEntry = initialRole === "seller" || initialRole === "buyer";

  // Login / Signup UI-only fields (pre-populated with demo defaults so user can enter directly)
  const [fullName, setFullName] = useState<string>(
    DEMO_DEFAULTS[initialRole || "seller"].name
  );
  const [email, setEmail] = useState<string>(
    DEMO_DEFAULTS[initialRole || "seller"].email
  );
  const [password, setPassword] = useState<string>(
    DEMO_DEFAULTS[initialRole || "seller"].password
  );
  const [confirmPassword, setConfirmPassword] = useState<string>(
    DEMO_DEFAULTS[initialRole || "seller"].password
  );
  const [extraField, setExtraField] = useState<string>(
    DEMO_DEFAULTS[initialRole || "seller"].detail
  );
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const DEMO_OTP = "123456";

  // Onboarding fields
  const [onboardRole, setOnboardRole] = useState<"seller" | "buyer">(
    selectedRole === "buyer" ? "buyer" : "seller"
  );
  const [craftFocus, setCraftFocus] = useState<CraftCategory>(activeArtisan.craftFocus);
  const [cluster, setCluster] = useState(activeArtisan.cluster);
  const [bizName, setBizName] = useState(buyerProfile.businessName);
  const [bizLocation, setBizLocation] = useState(buyerProfile.location);

  // Sync defaults when navigating between /login, /register, /login?role=seller, /login?role=buyer
  useEffect(() => {
    const nextRole: "seller" | "buyer" =
      initialRole || (accountRole === "buyer" ? "buyer" : "seller");
    setAccountRole(nextRole);
    setFullName(DEMO_DEFAULTS[nextRole].name);
    setEmail(DEMO_DEFAULTS[nextRole].email);
    setPassword(DEMO_DEFAULTS[nextRole].password);
    setConfirmPassword(DEMO_DEFAULTS[nextRole].password);
    setExtraField(DEMO_DEFAULTS[nextRole].detail);
    setOtpStep(false);
    setOtpCode("");
    setOtpNotice(null);
    setErrMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRole, mode]);

  function handleRoleChange(role: "seller" | "buyer") {
    setAccountRole(role);
    setFullName(DEMO_DEFAULTS[role].name);
    setEmail(DEMO_DEFAULTS[role].email);
    setPassword(DEMO_DEFAULTS[role].password);
    setConfirmPassword(DEMO_DEFAULTS[role].password);
    setExtraField(DEMO_DEFAULTS[role].detail);
    setOtpStep(false);
    setOtpCode("");
    setOtpNotice(null);
    setErrMsg(null);
  }

  function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);

    if (!email.trim() || !password.trim()) {
      setErrMsg("Please enter your email or mobile number and password.");
      return;
    }

    if (mode === "register") {
      if (!fullName.trim()) {
        setErrMsg("Please enter your full name to create an account.");
        return;
      }
      if (password !== confirmPassword) {
        setErrMsg("Passwords do not match. Please double-check.");
        return;
      }
      // Step 1 of Signup: simulate sending email OTP
      setOtpStep(true);
      setOtpCode(DEMO_OTP);
      setOtpNotice(`Demo OTP ${DEMO_OTP} sent to ${email.trim()}.`);
      return;
    }

    // UI-only demo login: opens default Artisan or Buyer interface
    onSelectRole(accountRole);
    onNavigate(DEMO_DEFAULTS[accountRole].destination);
  }

  function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);
    if (otpCode.trim() !== DEMO_OTP) {
      setErrMsg(`Invalid OTP. Please enter the demo email OTP ${DEMO_OTP}.`);
      return;
    }
    onSelectRole(accountRole);
    onNavigate(DEMO_DEFAULTS[accountRole].destination);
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

  const activeMeta = DEMO_DEFAULTS[accountRole];
  const isAuthForm = mode === "login" || mode === "register";
  const switchRoute =
    mode === "login"
      ? roleLockedFromEntry
        ? `/register?role=${accountRole}`
        : "/register"
      : roleLockedFromEntry
        ? `/login?role=${accountRole}`
        : "/login";

  return (
    <div className="pallet-bg min-h-screen text-pb-ink flex flex-col">
      {/* Top Navbar matching the landing page */}
      <header className="sticky top-0 z-40 w-full">
        <nav
          aria-label="Auth navigation"
          className="pallet-glass flex w-full items-center justify-between gap-4 border-x-0 border-t-0 px-4 py-2.5 shadow-card md:px-8"
        >
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="inline-flex items-center gap-2 rounded-full cursor-pointer"
          >
            <BrandMark className="size-8" />
            <span className="text-lg font-bold tracking-tight text-pb-ink">KalaSetu</span>
          </button>

          <div className="flex items-center gap-2">
            {onToggleTheme && <ThemeToggle theme={theme} onToggle={onToggleTheme} />}
            <button
              type="button"
              onClick={() => onNavigate("/")}
              className="pallet-glass inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-pb-ink transition-colors hover:bg-pb-paper cursor-pointer"
            >
              <ArrowLeft className="size-4" />
              <span className="hidden sm:inline">Back to Home</span>
            </button>
          </div>
        </nav>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:px-6 md:py-14">
        {isAuthForm && (
          <div className="mx-auto w-full max-w-lg">
            {/* Centered Auth Form Card */}
            <section
              aria-labelledby="auth-heading"
              className="pallet-glass flex flex-col justify-between gap-6 rounded-[2.5rem] border border-pb-border p-6 shadow-float sm:p-8 xl:p-10"
            >
              <div className="flex flex-col gap-6">
                {/* Header */}
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full bg-pb-mist px-3 py-1 text-xs font-semibold text-pb-ink border border-pb-border">
                      <span
                        aria-hidden="true"
                        className={`size-2 rounded-full ${accountRole === "seller" ? "bg-pb-zest" : "bg-pb-tangerine"
                          }`}
                      />
                      {roleLockedFromEntry
                        ? activeMeta.badge
                        : "Choose your workspace"}
                    </span>
                    <span className="text-xs font-medium text-pb-ink-muted">
                      Demo data pre-filled
                    </span>
                  </div>

                  <h1
                    id="auth-heading"
                    className="display-pb mt-1 text-[clamp(2rem,4vw,2.75rem)] text-pb-ink"
                  >
                    {mode === "login" ? "Log in" : "Create account"}
                  </h1>
                  <p className="text-sm leading-relaxed text-pb-ink-muted">
                    {mode === "login"
                      ? roleLockedFromEntry
                        ? `Sign in to continue to your ${activeMeta.shortLabel.toLowerCase()} interface. Default demo details are pre-filled so you can jump straight in.`
                        : "Choose whether you are an Artisan or a Buyer, then sign in with the demo details below."
                      : roleLockedFromEntry
                        ? `New to KalaSetu? Set up your ${activeMeta.shortLabel.toLowerCase()} account to get started.`
                        : "Choose whether you are joining as an Artisan or a Buyer, then create your account."}
                  </p>
                </div>

                {/* Role Selector — ALWAYS shown when coming from upper-right buttons, and easy to switch otherwise */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-pb-ink-muted">
                      {roleLockedFromEntry ? "Entering as" : "I am a"}
                    </span>
                    {roleLockedFromEntry && (
                      <span className="text-xs text-pb-ink-muted">
                        Switch anytime
                      </span>
                    )}
                  </div>
                  <div
                    role="radiogroup"
                    aria-label="Account type"
                    className="grid grid-cols-2 gap-2.5"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={accountRole === "seller"}
                      onClick={() => handleRoleChange("seller")}
                      className={`group flex items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-200 cursor-pointer ${accountRole === "seller"
                          ? "border-pb-ink bg-pb-ink text-pb-paper shadow-card"
                          : "border-pb-border bg-pb-paper/80 text-pb-ink hover:bg-pb-paper"
                        }`}
                    >
                      <span
                        className={`grid size-9 shrink-0 place-items-center rounded-xl transition-colors ${accountRole === "seller"
                            ? "bg-pb-zest text-[#0c1a3d]"
                            : "bg-pb-ice text-pb-ink"
                          }`}
                      >
                        <Store className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold leading-tight">
                          Artisan / Artist
                        </span>
                        <span
                          className={`block truncate text-[11px] ${accountRole === "seller"
                              ? "text-pb-paper/75"
                              : "text-pb-ink-muted"
                            }`}
                        >
                          Sell &amp; list crafts
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      role="radio"
                      aria-checked={accountRole === "buyer"}
                      onClick={() => handleRoleChange("buyer")}
                      className={`group flex items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-200 cursor-pointer ${accountRole === "buyer"
                          ? "border-pb-ink bg-pb-ink text-pb-paper shadow-card"
                          : "border-pb-border bg-pb-paper/80 text-pb-ink hover:bg-pb-paper"
                        }`}
                    >
                      <span
                        className={`grid size-9 shrink-0 place-items-center rounded-xl transition-colors ${accountRole === "buyer"
                            ? "bg-pb-tangerine text-[#0c1a3d]"
                            : "bg-pb-ice text-pb-ink"
                          }`}
                      >
                        <Building2 className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold leading-tight">
                          Buyer
                        </span>
                        <span
                          className={`block truncate text-[11px] ${accountRole === "buyer"
                              ? "text-pb-paper/75"
                              : "text-pb-ink-muted"
                            }`}
                        >
                          Explore &amp; source
                        </span>
                      </span>
                    </button>
                  </div>
                </div>

                {errMsg && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-pb-tangerine/40 bg-pb-tangerine/15 px-4 py-3 text-xs font-medium text-pb-ink"
                  >
                    {errMsg}
                  </div>
                )}

                {/* Form / Email OTP Verification */}
                {mode === "register" && otpStep ? (
                  <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
                    {otpNotice && (
                      <div className="rounded-2xl border border-pb-zest/60 bg-pb-zest/20 px-4 py-3 text-xs font-medium text-pb-ink">
                        {otpNotice}
                      </div>
                    )}

                    <label className="flex flex-col gap-1.5 text-xs font-semibold text-pb-ink-muted">
                      <span>Enter 6-digit email OTP</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                        placeholder="123456"
                        className="h-14 w-full rounded-full border border-pb-border bg-pb-paper px-5 text-center font-mono text-xl font-bold tracking-[0.45em] text-pb-ink placeholder:text-pb-ink-muted/50 focus:border-pb-ink focus:outline-none"
                      />
                    </label>

                    <div className="flex items-center justify-between px-1 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setOtpStep(false);
                          setErrMsg(null);
                        }}
                        className="font-semibold text-pb-ink-muted hover:text-pb-ink cursor-pointer"
                      >
                        ← Edit details
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpCode(DEMO_OTP);
                          setErrMsg(null);
                          setOtpNotice(`New demo OTP ${DEMO_OTP} resent to ${email.trim()}.`);
                        }}
                        className="font-semibold text-pb-ink hover:underline cursor-pointer"
                      >
                        Resend OTP
                      </button>
                    </div>

                    <PillButton
                      type="submit"
                      variant={accountRole === "seller" ? "zest" : "tangerine"}
                      className="mt-2 w-full justify-between"
                    >
                      Verify OTP &amp; Continue
                    </PillButton>
                  </form>
                ) : (
                  <form onSubmit={handleAuthSubmit} className="flex flex-col gap-4">
                    {mode === "register" && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="flex flex-col gap-1.5 text-xs font-semibold text-pb-ink-muted">
                          <span>Full name</span>
                          <div className="relative">
                            <User className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-pb-ink-muted" />
                            <input
                              type="text"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              placeholder={activeMeta.name}
                              className="h-12 w-full rounded-full border border-pb-border bg-pb-paper pl-11 pr-4 text-sm font-normal text-pb-ink placeholder:text-pb-ink-muted/70 focus:border-pb-ink focus:outline-none"
                            />
                          </div>
                        </label>

                        <label className="flex flex-col gap-1.5 text-xs font-semibold text-pb-ink-muted">
                          <span>{activeMeta.detailLabel}</span>
                          <div className="relative">
                            <MapPin className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-pb-ink-muted" />
                            <input
                              type="text"
                              value={extraField}
                              onChange={(e) => setExtraField(e.target.value)}
                              placeholder={activeMeta.detailPlaceholder}
                              className="h-12 w-full rounded-full border border-pb-border bg-pb-paper pl-11 pr-4 text-sm font-normal text-pb-ink placeholder:text-pb-ink-muted/70 focus:border-pb-ink focus:outline-none"
                            />
                          </div>
                        </label>
                      </div>
                    )}

                    <label className="flex flex-col gap-1.5 text-xs font-semibold text-pb-ink-muted">
                      <span>Email or mobile number</span>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-pb-ink-muted" />
                        <input
                          type="text"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={activeMeta.email}
                          className="h-12 w-full rounded-full border border-pb-border bg-pb-paper pl-11 pr-4 text-sm font-normal text-pb-ink placeholder:text-pb-ink-muted/70 focus:border-pb-ink focus:outline-none"
                        />
                      </div>
                    </label>

                    <div className={mode === "register" ? "grid gap-4 sm:grid-cols-2" : ""}>
                      <label className="flex flex-col gap-1.5 text-xs font-semibold text-pb-ink-muted">
                        <span>Password</span>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-pb-ink-muted" />
                          <input
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter password"
                            className="h-12 w-full rounded-full border border-pb-border bg-pb-paper pl-11 pr-11 text-sm font-normal text-pb-ink placeholder:text-pb-ink-muted/70 focus:border-pb-ink focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-pb-ink-muted hover:text-pb-ink cursor-pointer"
                          >
                            {showPassword ? (
                              <EyeOff className="size-4" />
                            ) : (
                              <Eye className="size-4" />
                            )}
                          </button>
                        </div>
                      </label>

                      {mode === "register" && (
                        <label className="flex flex-col gap-1.5 text-xs font-semibold text-pb-ink-muted">
                          <span>Confirm password</span>
                          <div className="relative">
                            <Lock className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-pb-ink-muted" />
                            <input
                              type={showPassword ? "text" : "password"}
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              placeholder="Confirm password"
                              className="h-12 w-full rounded-full border border-pb-border bg-pb-paper pl-11 pr-4 text-sm font-normal text-pb-ink placeholder:text-pb-ink-muted/70 focus:border-pb-ink focus:outline-none"
                            />
                          </div>
                        </label>
                      )}
                    </div>

                    {mode === "login" && (
                      <div className="flex items-center justify-between px-1 text-xs">
                        <label className="inline-flex items-center gap-2 text-pb-ink-muted cursor-pointer">
                          <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            className="size-4 rounded accent-[#0c1a3d] cursor-pointer"
                          />
                          <span>Keep me signed in</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setErrMsg(
                              "Password reset is disabled in this UI demo. Click Log in to continue with the default data."
                            )
                          }
                          className="font-semibold text-pb-ink hover:underline cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      </div>
                    )}

                    <PillButton
                      type="submit"
                      variant={accountRole === "seller" ? "zest" : "tangerine"}
                      className="mt-2 w-full justify-between"
                    >
                      {mode === "login"
                        ? `Log in as ${activeMeta.shortLabel}`
                        : "Send Email OTP"}
                    </PillButton>
                  </form>
                )}
              </div>

              {/* Switch between Login & Signup directly below */}
              <div className="flex flex-col gap-3 border-t border-pb-border pt-5 text-center">
                <p className="text-sm text-pb-ink-muted">
                  {mode === "login" ? "New to KalaSetu?" : "Already have an account?"}{" "}
                  <button
                    type="button"
                    onClick={() => onNavigate(switchRoute)}
                    className="font-bold text-pb-ink underline decoration-pb-zest decoration-2 underline-offset-4 hover:opacity-80 cursor-pointer"
                  >
                    {mode === "login" ? "Sign up" : "Log in"}
                  </button>
                </p>
                <p className="text-xs text-pb-ink-muted">
                  Frontend preview only — submitting opens the{" "}
                  <span className="font-semibold text-pb-ink">
                    {activeMeta.shortLabel}
                  </span>{" "}
                  workspace using default sample data.
                </p>
              </div>
            </section>
          </div>
        )}

        {mode === "select-role" && (
          <div className="w-full max-w-4xl space-y-6">
            <div className="text-center space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-pb-ink-muted">
                Choose Your Workspace
              </p>
              <h1 className="display-pb text-3xl sm:text-5xl text-pb-ink">
                How are you using KalaSetu today?
              </h1>
              <p className="text-sm text-pb-ink-muted">
                Pick an interface to continue.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <RoleCard
                icon={<Store className="w-6 h-6 text-[#0c1a3d]" />}
                iconBg="bg-pb-zest"
                title="Artisan / Artist"
                subtitle="Voice-first Studio"
                description="Snap photos, speak in your regional language, check fair pricing, and respond to B2B quotes."
                cta="Open Seller Login"
                onClick={() => {
                  onSelectRole("seller");
                  onNavigate("/login?role=seller");
                }}
                secondary="Direct to Dashboard"
                onSecondary={() => {
                  onSelectRole("seller");
                  onNavigate("/seller/dashboard");
                }}
              />
              <RoleCard
                icon={<Building2 className="w-6 h-6 text-[#0c1a3d]" />}
                iconBg="bg-pb-tangerine"
                title="Buyer"
                subtitle="B2B Sourcing Portal"
                description="Discover crafts with AI search, compare cluster MOQs, send bulk RFQs, and track orders."
                cta="Open Buyer Login"
                onClick={() => {
                  onSelectRole("buyer");
                  onNavigate("/login?role=buyer");
                }}
                secondary="Direct to Marketplace"
                onSecondary={() => {
                  onSelectRole("buyer");
                  onNavigate("/buyer/explore");
                }}
              />
              <RoleCard
                icon={<ShieldCheck className="w-6 h-6 text-pb-paper" />}
                iconBg="bg-pb-ink"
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
          <div className="pallet-glass w-full max-w-xl rounded-[2.5rem] border border-pb-border p-6 shadow-float sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-pb-ink-muted flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Guided Setup
                </p>
                <h1 className="display-pb text-2xl sm:text-3xl text-pb-ink">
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

            <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-pb-mist border border-pb-border">
              {(["seller", "buyer"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setOnboardRole(r)}
                  className={`h-10 rounded-full text-xs font-semibold cursor-pointer transition-colors ${onboardRole === r
                      ? "bg-pb-ink text-pb-paper shadow-card"
                      : "text-pb-ink-muted hover:text-pb-ink"
                    }`}
                >
                  {r === "seller" ? "Artisan / Artist" : "Buyer"}
                </button>
              ))}
            </div>

            {onboardRole === "seller" ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-pb-ink-muted">Your Language</p>
                  <div className="grid grid-cols-3 gap-2">
                    {LANGUAGES.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => onSelectLanguage(l.code)}
                        className={`h-10 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${language === l.code
                            ? "bg-pb-zest border-pb-zest text-[#0c1a3d]"
                            : "bg-pb-paper border-pb-border text-pb-ink"
                          }`}
                      >
                        {l.nativeLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-pb-ink-muted">Primary Craft</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(Object.keys(t.categories) as CraftCategory[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCraftFocus(c)}
                        className={`h-10 px-3 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${craftFocus === c
                            ? "bg-pb-ink border-pb-ink text-pb-paper"
                            : "bg-pb-paper border-pb-border text-pb-ink"
                          }`}
                      >
                        {t.categories[c]}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block space-y-1.5 text-xs font-semibold text-pb-ink-muted">
                  <span>Craft Cluster / Town</span>
                  <input
                    value={cluster}
                    onChange={(e) => setCluster(e.target.value)}
                    className="w-full h-12 px-5 rounded-full bg-pb-paper border border-pb-border text-sm text-pb-ink font-normal"
                  />
                </label>
              </div>
            ) : (
              <div className="space-y-4">
                <label className="block space-y-1.5 text-xs font-semibold text-pb-ink-muted">
                  <span>Business / Organization Name</span>
                  <input
                    value={bizName}
                    onChange={(e) => setBizName(e.target.value)}
                    className="w-full h-12 px-5 rounded-full bg-pb-paper border border-pb-border text-sm text-pb-ink font-normal"
                  />
                </label>
                <label className="block space-y-1.5 text-xs font-semibold text-pb-ink-muted">
                  <span>Delivery City / State</span>
                  <input
                    value={bizLocation}
                    onChange={(e) => setBizLocation(e.target.value)}
                    className="w-full h-12 px-5 rounded-full bg-pb-paper border border-pb-border text-sm text-pb-ink font-normal"
                  />
                </label>
              </div>
            )}

            {errMsg && (
              <div className="p-3 rounded-2xl bg-pb-tangerine/15 border border-pb-tangerine/40 text-xs text-pb-ink">
                {errMsg}
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleCompleteOnboarding}
              className="w-full h-12 rounded-full bg-pb-ink hover:opacity-90 text-pb-paper text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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
  iconBg,
  title,
  subtitle,
  description,
  cta,
  onClick,
  secondary,
  onSecondary,
}: {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  subtitle: string;
  description: string;
  cta: string;
  onClick: () => void;
  secondary?: string;
  onSecondary?: () => void;
}) {
  return (
    <div className="pallet-glass rounded-[2rem] border border-pb-border p-6 shadow-card flex flex-col gap-4">
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${iconBg}`}>
        {icon}
      </div>
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-pb-ink-muted">
          {subtitle}
        </p>
        <h2 className="text-xl font-bold text-pb-ink">{title}</h2>
        <p className="text-xs text-pb-ink-muted leading-relaxed">{description}</p>
      </div>
      <div className="mt-auto space-y-2 pt-2">
        <button
          type="button"
          onClick={onClick}
          className="w-full h-11 rounded-full bg-pb-ink hover:opacity-90 text-pb-paper text-xs font-semibold cursor-pointer"
        >
          {cta}
        </button>
        {secondary && onSecondary && (
          <button
            type="button"
            onClick={onSecondary}
            className="w-full h-10 rounded-full border border-pb-border bg-pb-paper hover:bg-pb-mist text-xs font-semibold text-pb-ink cursor-pointer"
          >
            {secondary}
          </button>
        )}
      </div>
    </div>
  );
}
