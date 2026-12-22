import { useEffect, useState } from "react";
import {
  Building2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Store,
  User,
  X,
} from "lucide-react";
import type { UserRole } from "../../types/index.ts";
import { BrandMark } from "../ui/BrandMark.tsx";
import { PillButton } from "../landing/PalletUI.tsx";

const DEMO_OTP = "123456";

const DEMO_DEFAULTS = {
  seller: {
    name: "Meera Devi",
    email: "meera@varanasilooms.in",
    password: "KalaSetu#Artisan2026!",
    detail: "Varanasi, Uttar Pradesh",
    detailLabel: "Craft cluster / town",
    shortLabel: "Artisan",
    badge: "Artisan Studio",
    destination: "/seller/dashboard",
  },
  buyer: {
    name: "Ananya Verma",
    email: "ananya@bazaarcollective.in",
    password: "KalaSetu#Buyer2026!",
    detail: "Bazaar Collective Sourcing",
    detailLabel: "Business name",
    shortLabel: "Buyer",
    badge: "Buyer Marketplace",
    destination: "/buyer/dashboard",
  },
} as const;

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

interface AuthModalProps {
  open: boolean;
  initialMode: "login" | "register";
  initialRole?: "seller" | "buyer" | null;
  onClose: () => void;
  onAuthenticated: (role: UserRole, destination: string) => void;
}

export function AuthModal({
  open,
  initialMode,
  initialRole = null,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [accountRole, setAccountRole] = useState<"seller" | "buyer">(
    initialRole || "seller"
  );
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

  // Sync mode & role when modal opens
  useEffect(() => {
    if (!open) return;
    const role: "seller" | "buyer" = initialRole || "seller";
    setMode(initialMode);
    setAccountRole(role);
    setFullName(DEMO_DEFAULTS[role].name);
    setEmail(DEMO_DEFAULTS[role].email);
    setPassword(DEMO_DEFAULTS[role].password);
    setConfirmPassword(DEMO_DEFAULTS[role].password);
    setExtraField(DEMO_DEFAULTS[role].detail);
    setShowPassword(false);
    setOtpStep(false);
    setOtpCode("");
    setOtpNotice(null);
    setErrMsg(null);
  }, [open, initialMode, initialRole]);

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

  if (!open) return null;

  const activeMeta = DEMO_DEFAULTS[accountRole];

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

  function handleModeSwitch(nextMode: "login" | "register") {
    setMode(nextMode);
    setOtpStep(false);
    setOtpCode("");
    setOtpNotice(null);
    setErrMsg(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);

    if (!email.trim() || !password.trim()) {
      setErrMsg("Please enter your email and password.");
      return;
    }

    if (mode === "register") {
      if (!fullName.trim()) {
        setErrMsg("Please enter your full name.");
        return;
      }
      if (password !== confirmPassword) {
        setErrMsg("Passwords do not match.");
        return;
      }
      setOtpStep(true);
      setOtpCode(DEMO_OTP);
      setOtpNotice(`Demo OTP ${DEMO_OTP} sent to ${email.trim()}.`);
      return;
    }

    onAuthenticated(accountRole, activeMeta.destination);
  }

  function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);
    if (otpCode.trim() !== DEMO_OTP) {
      setErrMsg(`Invalid OTP. Please enter ${DEMO_OTP}.`);
      return;
    }
    onAuthenticated(accountRole, activeMeta.destination);
  }

  function handleGoogleSignup() {
    onAuthenticated(accountRole, activeMeta.destination);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4"
    >
      {/* Blurred Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#0c1a3d]/45 backdrop-blur-md"
      />

      {/* Compact No-Scrollbar Card — consistent size across Login & Signup */}
      <div className="relative z-10 flex w-full max-w-[440px] min-h-[515px] flex-col justify-between rounded-[2rem] border border-pb-border bg-pb-paper/95 p-5 text-pb-ink shadow-float backdrop-blur-xl sm:px-7 sm:py-5">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 grid size-8 place-items-center rounded-full border border-pb-border bg-pb-mist text-pb-ink-muted transition-colors hover:bg-pb-ink hover:text-pb-paper cursor-pointer"
        >
          <X className="size-4" />
        </button>

        {/* Brand & Title */}
        <div className="flex flex-col gap-1 pr-8">
          <div className="flex items-center gap-2">
            <BrandMark className="size-6" />
            <span className="text-sm font-bold tracking-tight text-pb-ink">
              KalaSetu
            </span>
            <span className="ml-1 inline-flex items-center gap-1.5 rounded-full border border-pb-border bg-pb-mist px-2.5 py-0.5 text-[10px] font-semibold text-pb-ink-muted">
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${
                  accountRole === "seller" ? "bg-pb-zest" : "bg-pb-tangerine"
                }`}
              />
              {activeMeta.badge}
            </span>
          </div>

          <h2
            id="auth-modal-title"
            className="display-pb mt-1 text-2xl sm:text-[1.75rem] text-pb-ink"
          >
            {mode === "login"
              ? "Log in"
              : otpStep
                ? "Verify email"
                : "Create account"}
          </h2>
          <p className="text-xs text-pb-ink-muted">
            {mode === "login"
              ? "Choose Artisan or Buyer and enter your workspace."
              : otpStep
                ? "Enter the 6-digit demo OTP sent to your email."
                : "Join KalaSetu as an Artisan or a Buyer."}
          </p>
        </div>

        {/* Role Selector (Artisan / Buyer) */}
        {!otpStep && (
          <div
            role="radiogroup"
            aria-label="Account type"
            className="mt-3.5 grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              role="radio"
              aria-checked={accountRole === "seller"}
              onClick={() => handleRoleChange("seller")}
              className={`flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-all cursor-pointer ${
                accountRole === "seller"
                  ? "border-pb-ink bg-pb-ink text-pb-paper shadow-sm"
                  : "border-pb-border bg-pb-mist/60 text-pb-ink hover:bg-pb-mist"
              }`}
            >
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-xl ${
                  accountRole === "seller"
                    ? "bg-pb-zest text-[#0c1a3d]"
                    : "bg-pb-paper text-pb-ink"
                }`}
              >
                <Store className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-bold leading-tight">
                  Artisan / Artist
                </span>
                <span
                  className={`block truncate text-[10px] ${
                    accountRole === "seller"
                      ? "text-pb-paper/75"
                      : "text-pb-ink-muted"
                  }`}
                >
                  Sell crafts
                </span>
              </span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={accountRole === "buyer"}
              onClick={() => handleRoleChange("buyer")}
              className={`flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-all cursor-pointer ${
                accountRole === "buyer"
                  ? "border-pb-ink bg-pb-ink text-pb-paper shadow-sm"
                  : "border-pb-border bg-pb-mist/60 text-pb-ink hover:bg-pb-mist"
              }`}
            >
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-xl ${
                  accountRole === "buyer"
                    ? "bg-pb-tangerine text-[#0c1a3d]"
                    : "bg-pb-paper text-pb-ink"
                }`}
              >
                <Building2 className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-bold leading-tight">
                  Buyer
                </span>
                <span
                  className={`block truncate text-[10px] ${
                    accountRole === "buyer"
                      ? "text-pb-paper/75"
                      : "text-pb-ink-muted"
                  }`}
                >
                  Source bulk
                </span>
              </span>
            </button>
          </div>
        )}

        {errMsg && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-pb-tangerine/40 bg-pb-tangerine/15 px-3 py-2 text-xs font-medium text-pb-ink"
          >
            {errMsg}
          </div>
        )}

        {/* Signup OTP Verification Step */}
        {mode === "register" && otpStep ? (
          <form onSubmit={handleVerifyOtp} className="mt-4 flex flex-col gap-3">
            {otpNotice && (
              <div className="rounded-xl border border-pb-zest/60 bg-pb-zest/20 px-3 py-2 text-xs font-medium text-pb-ink">
                {otpNotice}
              </div>
            )}

            <label className="flex flex-col gap-1 text-[11px] font-semibold text-pb-ink-muted">
              <span>6-digit email OTP</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="h-12 w-full rounded-full border border-pb-border bg-pb-mist px-4 text-center font-mono text-lg font-bold tracking-[0.4em] text-pb-ink focus:border-pb-ink focus:outline-none"
              />
            </label>

            <div className="flex items-center justify-between px-1 text-[11px]">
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
              size="sm"
              className="mt-1 w-full justify-between"
            >
              Verify OTP &amp; Continue
            </PillButton>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="mt-3.5 flex flex-col gap-2.5">
            {mode === "register" && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-[11px] font-semibold text-pb-ink-muted">
                  <span>Full name</span>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-pb-ink-muted" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={activeMeta.name}
                      className="h-10 w-full rounded-full border border-pb-border bg-pb-mist/60 pl-9 pr-3 text-xs font-normal text-pb-ink focus:border-pb-ink focus:bg-pb-paper focus:outline-none"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1 text-[11px] font-semibold text-pb-ink-muted">
                  <span>{activeMeta.detailLabel}</span>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-pb-ink-muted" />
                    <input
                      type="text"
                      value={extraField}
                      onChange={(e) => setExtraField(e.target.value)}
                      placeholder={activeMeta.detail}
                      className="h-10 w-full rounded-full border border-pb-border bg-pb-mist/60 pl-9 pr-3 text-xs font-normal text-pb-ink focus:border-pb-ink focus:bg-pb-paper focus:outline-none"
                    />
                  </div>
                </label>
              </div>
            )}

            <label className="flex flex-col gap-1 text-[11px] font-semibold text-pb-ink-muted">
              <span>Email address</span>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-pb-ink-muted" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={activeMeta.email}
                  className="h-10 w-full rounded-full border border-pb-border bg-pb-mist/60 pl-9 pr-4 text-xs font-normal text-pb-ink focus:border-pb-ink focus:bg-pb-paper focus:outline-none"
                />
              </div>
            </label>

            <div
              className={
                mode === "register" ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2" : ""
              }
            >
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-pb-ink-muted">
                <span>Password</span>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-pb-ink-muted" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="h-10 w-full rounded-full border border-pb-border bg-pb-mist/60 pl-9 pr-9 text-xs font-normal text-pb-ink focus:border-pb-ink focus:bg-pb-paper focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-pb-ink-muted hover:text-pb-ink cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="size-3.5" />
                    ) : (
                      <Eye className="size-3.5" />
                    )}
                  </button>
                </div>
              </label>

              {mode === "register" && (
                <label className="flex flex-col gap-1 text-[11px] font-semibold text-pb-ink-muted">
                  <span>Confirm password</span>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-pb-ink-muted" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm"
                      className="h-10 w-full rounded-full border border-pb-border bg-pb-mist/60 pl-9 pr-3 text-xs font-normal text-pb-ink focus:border-pb-ink focus:bg-pb-paper focus:outline-none"
                    />
                  </div>
                </label>
              )}
            </div>

            {mode === "login" && (
              <div className="flex items-center justify-between px-1 pt-0.5 text-[11px]">
                <label className="inline-flex items-center gap-1.5 text-pb-ink-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="size-3.5 rounded accent-[#0c1a3d] cursor-pointer"
                  />
                  <span>Keep me signed in</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setErrMsg("Password reset is unavailable in this UI demo.")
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
              size="sm"
              className="mt-1.5 w-full justify-between"
            >
              {mode === "login"
                ? `Log in as ${activeMeta.shortLabel}`
                : "Send Email OTP"}
            </PillButton>

            {/* Continue / Sign up with Google */}
            <div className="my-0.5 flex items-center gap-2.5 text-[10px] font-semibold uppercase tracking-wider text-pb-ink-muted">
              <span className="h-px flex-1 bg-pb-border" />
              <span>or</span>
              <span className="h-px flex-1 bg-pb-border" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignup}
              className="flex h-10 w-full items-center justify-center gap-2.5 rounded-full border border-pb-border bg-pb-paper text-xs font-semibold text-pb-ink shadow-xs transition-colors hover:bg-pb-mist cursor-pointer"
            >
              <GoogleIcon />
              <span>
                {mode === "login" ? "Continue with Google" : "Sign up with Google"}
              </span>
            </button>
          </form>
        )}

        {/* Footer Switch */}
        <div className="mt-4 flex flex-col gap-2 border-t border-pb-border pt-3 text-center text-xs text-pb-ink-muted">
          <p>
            {mode === "login" ? "New to KalaSetu? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => handleModeSwitch(mode === "login" ? "register" : "login")}
              className="font-bold text-pb-ink underline decoration-pb-zest decoration-2 underline-offset-4 hover:opacity-80 cursor-pointer"
            >
              {mode === "login" ? "Sign up" : "Log in"}
            </button>
          </p>
          {accountRole === "buyer" && (
            <button
              type="button"
              onClick={() => onAuthenticated("guest", "/buyer/dashboard")}
              className="text-[11px] font-semibold text-pb-ink-muted hover:text-pb-ink transition-colors cursor-pointer"
            >
              Skip for now — browse marketplace →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
