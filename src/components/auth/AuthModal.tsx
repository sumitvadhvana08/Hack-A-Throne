import { useEffect, useState } from "react";
import { Building2, Eye, EyeOff, Loader2, Lock, Mail, Store, User, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import { authApi } from "../../lib/authApi.ts";
import type { UserRole } from "../../types/index.ts";
import { BrandMark } from "../ui/BrandMark.tsx";
import { PillButton } from "../landing/PalletUI.tsx";

const ROLE_META = {
  seller: {
    apiRole: "SELLER" as const,
    badge: "Artisan Studio",
    shortLabel: "Artisan",
    destination: "/seller/dashboard",
  },
  buyer: {
    apiRole: "BUYER" as const,
    badge: "Buyer Marketplace",
    shortLabel: "Buyer",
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
  const { login } = useAuth();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [accountRole, setAccountRole] = useState<"seller" | "buyer">(
    initialRole || "seller"
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [addRoleInfo, setAddRoleInfo] = useState<{
    maskedEmail: string;
    existingRole: "Seller" | "Buyer";
    newRole: "Seller" | "Buyer";
  } | null>(null);
  const [roleNotAdded, setRoleNotAdded] = useState<"seller" | "buyer" | null>(null);
  const [conflictExists, setConflictExists] = useState(false);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setAccountRole(initialRole || "seller");
    setShowPassword(false);
    setOtpStep(false);
    setOtpCode("");
    setAddRoleInfo(null);
    setRoleNotAdded(null);
    setConflictExists(false);
    setNoticeMsg(null);
    setErrMsg(null);
    setLoading(false);
    setCooldown(0);
  }, [open, initialMode, initialRole]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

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

  const activeMeta = ROLE_META[accountRole];

  function handleRoleChange(role: "seller" | "buyer") {
    setAccountRole(role);
    setRoleNotAdded(null);
    setConflictExists(false);
    setErrMsg(null);
  }

  function handleModeSwitch(nextMode: "login" | "register") {
    setMode(nextMode);
    setOtpStep(false);
    setOtpCode("");
    setAddRoleInfo(null);
    setRoleNotAdded(null);
    setConflictExists(false);
    setNoticeMsg(null);
    setErrMsg(null);
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);
    setNoticeMsg(null);
    setRoleNotAdded(null);
    setConflictExists(false);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrMsg("Please enter a valid email address.");
      return;
    }
    if (!password.trim()) {
      setErrMsg("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.login({
        email: normalizedEmail,
        password,
        role: activeMeta.apiRole,
      });

      if (res.requiresOtp) {
        setOtpStep(true);
        setCooldown(res.cooldownSeconds || 60);
        setNoticeMsg(
          res.message || `Your email is not verified yet. Enter the OTP sent to ${normalizedEmail}.`
        );
        return;
      }

      if (res.accessToken && res.user) {
        login(res.accessToken, res.user);
        const active = res.user.activeRole ?? res.user.role;
        if (active === "BUYER") {
          onAuthenticated("buyer", "/buyer/dashboard");
        } else if (active === "ADMIN") {
          onAuthenticated("admin", "/admin");
        } else {
          onAuthenticated("seller", "/seller/dashboard");
        }
      }
    } catch (err) {
      const typed = err as Error & { status?: number; code?: string; retryAfterSeconds?: number };
      if (typed.retryAfterSeconds) {
        setCooldown(typed.retryAfterSeconds);
      }
      if (typed.code === "ROLE_NOT_ADDED") {
        setRoleNotAdded(accountRole);
      }
      setErrMsg(typed.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);
    setNoticeMsg(null);
    setRoleNotAdded(null);
    setConflictExists(false);

    const normalizedEmail = email.trim().toLowerCase();
    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrMsg("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrMsg("Please enter a valid email address.");
      return;
    }
    if (!password.trim() || password.length < 8) {
      setErrMsg("Please enter a password of at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.register({
        fullName: fullName.trim(),
        email: normalizedEmail,
        password,
        role: activeMeta.apiRole,
      });
      setOtpStep(true);
      setCooldown(res.cooldownSeconds || 60);
      if (res.status === "ADD_ROLE_OTP_SENT") {
        const newRoleLabel = accountRole === "buyer" ? "Buyer" : "Seller";
        const existingRoleLabel = accountRole === "buyer" ? "Seller" : "Buyer";
        setAddRoleInfo({
          maskedEmail: res.email,
          existingRole: existingRoleLabel,
          newRole: newRoleLabel,
        });
        setNoticeMsg(
          `This email already has a ${existingRoleLabel} account. Enter the code we sent to ${res.email} to add a ${newRoleLabel} account.`
        );
      } else {
        setAddRoleInfo(null);
        setNoticeMsg(
          res.message || "A 6-digit verification code has been sent to your email."
        );
      }
    } catch (err) {
      const typed = err as Error & { status?: number; retryAfterSeconds?: number };
      if (typed.retryAfterSeconds) {
        setCooldown(typed.retryAfterSeconds);
      }
      if (typed.status === 409) {
        setConflictExists(true);
      }
      setErrMsg(
        typed.message || "Could not create account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    if (cooldown > 0 || loading) return;
    setErrMsg(null);
    setNoticeMsg(null);
    setLoading(true);
    try {
      const res = await authApi.resendOtp({
        email: email.trim().toLowerCase(),
        role: activeMeta.apiRole,
        fullName: fullName.trim() ? fullName.trim() : undefined,
      });
      setCooldown(res.cooldownSeconds || 60);
      setNoticeMsg(res.message || "A new 6-digit code has been sent to your email.");
    } catch (err) {
      const typed = err as Error & { retryAfterSeconds?: number };
      if (typed.retryAfterSeconds) {
        setCooldown(typed.retryAfterSeconds);
      }
      setErrMsg(typed.message || "Unable to resend verification code.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setErrMsg("Please enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.verifyOtp({
        email: email.trim().toLowerCase(),
        otp: otpCode.trim(),
        role: activeMeta.apiRole,
        fullName: fullName.trim() ? fullName.trim() : undefined,
      });

      login(res.accessToken, res.user);

      const active = res.user.activeRole ?? res.user.role;
      if (active === "BUYER") {
        onAuthenticated("buyer", "/buyer/dashboard");
      } else if (active === "ADMIN") {
        onAuthenticated("admin", "/admin");
      } else {
        onAuthenticated("seller", "/seller/dashboard");
      }
    } catch (err) {
      setErrMsg(
        err instanceof Error ? err.message : "Invalid or expired verification code."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleContinueWithGoogle() {
    window.location.href = authApi.getGoogleAuthUrl(accountRole);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#0c1a3d]/45 backdrop-blur-md"
      />

      <div className="relative z-10 flex w-full max-w-[440px] flex-col justify-between gap-4 rounded-[2rem] border border-pb-border bg-pb-paper/95 p-5 text-pb-ink shadow-float backdrop-blur-xl sm:px-7 sm:py-6">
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
                className={`size-1.5 rounded-full ${accountRole === "seller" ? "bg-pb-zest" : "bg-pb-tangerine"
                  }`}
              />
              {activeMeta.badge}
            </span>
          </div>

          <h2
            id="auth-modal-title"
            className="display-pb mt-1 text-2xl sm:text-[1.75rem] text-pb-ink"
          >
            {otpStep
              ? "Verify email"
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </h2>
          <p className="text-xs text-pb-ink-muted">
            {otpStep
              ? addRoleInfo
                ? `Enter the code sent to ${addRoleInfo.maskedEmail} to add a ${addRoleInfo.newRole} account.`
                : `Enter the 6-digit code sent to ${email.trim()}.`
              : mode === "login"
                ? "Sign in with your email and password."
                : "Create your account with email, password, or Google."}
          </p>
        </div>

        {/* Role Selector (Artisan / Buyer) */}
        {!otpStep && (
          <div
            role="radiogroup"
            aria-label="Account type"
            className="grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              role="radio"
              aria-checked={accountRole === "seller"}
              onClick={() => handleRoleChange("seller")}
              className={`flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-all cursor-pointer ${accountRole === "seller"
                  ? "border-pb-ink bg-pb-ink text-pb-paper shadow-sm"
                  : "border-pb-border bg-pb-mist/60 text-pb-ink hover:bg-pb-mist"
                }`}
            >
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-xl ${accountRole === "seller"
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
                  className={`block truncate text-[10px] ${accountRole === "seller"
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
              className={`flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-all cursor-pointer ${accountRole === "buyer"
                  ? "border-pb-ink bg-pb-ink text-pb-paper shadow-sm"
                  : "border-pb-border bg-pb-mist/60 text-pb-ink hover:bg-pb-mist"
                }`}
            >
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-xl ${accountRole === "buyer"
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
                  className={`block truncate text-[10px] ${accountRole === "buyer"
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
            className="rounded-xl border border-pb-tangerine/40 bg-pb-tangerine/15 px-3 py-2 text-xs font-medium text-pb-ink space-y-2"
          >
            <p>{errMsg}</p>
            {roleNotAdded && (
              <button
                type="button"
                onClick={() => {
                  setAccountRole(roleNotAdded);
                  handleModeSwitch("register");
                }}
                className="inline-flex h-7 items-center rounded-full bg-pb-ink px-3 text-[11px] font-bold text-pb-paper cursor-pointer hover:opacity-90"
              >
                Create {roleNotAdded === "buyer" ? "Buyer" : "Seller"} account
              </button>
            )}
            {conflictExists && (
              <button
                type="button"
                onClick={() => handleModeSwitch("login")}
                className="inline-flex items-center text-[11px] font-bold text-pb-ink underline decoration-pb-zest decoration-2 underline-offset-2 cursor-pointer"
              >
                Sign in
              </button>
            )}
          </div>
        )}

        {noticeMsg && (
          <div className="rounded-xl border border-pb-zest/60 bg-pb-zest/20 px-3 py-2 text-xs font-medium text-pb-ink">
            {noticeMsg}
          </div>
        )}

        {otpStep ? (
          <form onSubmit={handleVerifyOtp} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-pb-ink-muted">
              <span>6-digit email OTP</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="••••••"
                className="h-12 w-full rounded-full border border-pb-border bg-pb-mist px-4 text-center font-mono text-lg font-bold tracking-[0.4em] text-pb-ink focus:border-pb-ink focus:outline-none"
              />
            </label>

            <div className="flex items-center justify-between px-1 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setOtpStep(false);
                  setErrMsg(null);
                  setNoticeMsg(null);
                }}
                className="font-semibold text-pb-ink-muted hover:text-pb-ink cursor-pointer"
              >
                ← Change email
              </button>
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={handleResendOtp}
                className="font-semibold text-pb-ink hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
              </button>
            </div>

            <PillButton
              type="submit"
              variant={accountRole === "seller" ? "zest" : "tangerine"}
              size="sm"
              className="mt-1 w-full justify-between"
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="size-3.5 animate-spin" />
                  Verifying...
                </span>
              ) : (
                "Verify OTP & Continue"
              )}
            </PillButton>
          </form>
        ) : (
          <div className="flex flex-col gap-3">
            <form
              onSubmit={mode === "login" ? handleLoginSubmit : handleSendOtp}
              className="flex flex-col gap-2.5"
            >
              {mode === "register" && (
                <label className="flex flex-col gap-1 text-[11px] font-semibold text-pb-ink-muted">
                  <span>Full name</span>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-pb-ink-muted" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={
                        accountRole === "seller" ? "Meera Devi" : "Ananya Verma"
                      }
                      className="h-10 w-full rounded-full border border-pb-border bg-pb-mist/60 pl-9 pr-3 text-xs font-normal text-pb-ink focus:border-pb-ink focus:bg-pb-paper focus:outline-none"
                    />
                  </div>
                </label>
              )}

              <label className="flex flex-col gap-1 text-[11px] font-semibold text-pb-ink-muted">
                <span>Email address</span>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-pb-ink-muted" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-10 w-full rounded-full border border-pb-border bg-pb-mist/60 pl-9 pr-3 text-xs font-normal text-pb-ink focus:border-pb-ink focus:bg-pb-paper focus:outline-none"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1 text-[11px] font-semibold text-pb-ink-muted">
                <span>Password</span>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-pb-ink-muted" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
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

              <PillButton
                type="submit"
                variant={accountRole === "seller" ? "zest" : "tangerine"}
                size="sm"
                className="mt-1 w-full justify-between"
              >
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="size-3.5 animate-spin" />
                    Sending code...
                  </span>
                ) : mode === "login" ? (
                  `Sign in as ${activeMeta.shortLabel}`
                ) : (
                  "Continue with Email OTP"
                )}
              </PillButton>
            </form>

            <div className="flex items-center gap-3 text-[11px] text-pb-ink-muted">
              <span className="h-px flex-1 bg-pb-border" />
              <span>or</span>
              <span className="h-px flex-1 bg-pb-border" />
            </div>

            {/* Google OAuth2 moved below the form */}
            <button
              type="button"
              onClick={handleContinueWithGoogle}
              className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-pb-border bg-pb-paper text-xs font-semibold text-pb-ink shadow-sm transition-colors hover:bg-pb-mist cursor-pointer"
            >
              <GoogleIcon />
              Continue with Google
            </button>
          </div>
        )}

        {/* Mode Switch */}
        <div className="border-t border-pb-border pt-3 text-center text-xs text-pb-ink-muted">
          {mode === "login" ? "New to KalaSetu?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => handleModeSwitch(mode === "login" ? "register" : "login")}
            className="font-bold text-pb-ink underline decoration-pb-zest decoration-2 underline-offset-4 hover:opacity-80 cursor-pointer"
          >
            {mode === "login" ? "Create account" : "Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}
