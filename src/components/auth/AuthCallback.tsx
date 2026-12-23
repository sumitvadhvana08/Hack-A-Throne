import { useEffect, useState } from "react";
import { Building2, Loader2, Store } from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import { authApi, type AuthUser } from "../../lib/authApi.ts";
import type { UserRole } from "../../types/index.ts";
import { BrandMark } from "../ui/BrandMark.tsx";
import { PillButton } from "../landing/PalletUI.tsx";

interface AuthCallbackProps {
  onAuthenticated: (role: UserRole, destination: string) => void;
  onBackHome: () => void;
}

export function AuthCallback({ onAuthenticated, onBackHome }: AuthCallbackProps) {
  const { login } = useAuth();
  const [status, setStatus] = useState<"loading" | "select-role" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [submittingRole, setSubmittingRole] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const error = params.get("error");

    if (error) {
      setErrorMsg(error);
      setStatus("error");
      return;
    }

    if (!code) {
      setErrorMsg("Missing Google authentication code. Please try signing in again.");
      setStatus("error");
      return;
    }

    let active = true;
    authApi
      .exchangeOAuthCode(code)
      .then((res) => {
        if (!active) return;
        // Clean opaque code from URL immediately
        window.history.replaceState({}, "", "/auth/callback");
        login(res.accessToken, res.user);
        setUser(res.user);
        if (res.needsRoleSelection || !res.user.role) {
          setStatus("select-role");
          return;
        }
        if (res.user.role === "BUYER") {
          onAuthenticated("buyer", "/buyer/dashboard");
        } else if (res.user.role === "ADMIN") {
          onAuthenticated("admin", "/admin");
        } else {
          onAuthenticated("seller", "/seller/dashboard");
        }
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Could not complete Google authentication."
        );
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [onAuthenticated]);

  async function handleChooseRole(role: "SELLER" | "BUYER") {
    setSubmittingRole(true);
    setErrorMsg(null);
    try {
      const res = await authApi.selectRole(role);
      login(res.accessToken, res.user);
      if (res.user.role === "BUYER") {
        onAuthenticated("buyer", "/buyer/dashboard");
      } else {
        onAuthenticated("seller", "/seller/dashboard");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save role.");
      setSubmittingRole(false);
    }
  }

  return (
    <div className="pallet-bg min-h-screen flex items-center justify-center px-4 text-pb-ink">
      <div className="w-full max-w-md rounded-[2rem] border border-pb-border bg-pb-paper/95 p-7 shadow-float backdrop-blur-xl text-center space-y-5">
        <div className="flex items-center justify-center gap-2">
          <BrandMark className="size-7" />
          <span className="text-base font-bold tracking-tight">KalaSetu</span>
        </div>

        {status === "loading" && (
          <div className="py-6 space-y-3">
            <Loader2 className="mx-auto size-8 animate-spin text-pb-ink" />
            <h1 className="display-pb text-xl">Completing Google Sign-In...</h1>
            <p className="text-xs text-pb-ink-muted">
              Verifying your session securely with the KalaSetu server.
            </p>
          </div>
        )}

        {status === "select-role" && (
          <div className="space-y-4 text-left">
            <div className="text-center space-y-1">
              <h1 className="display-pb text-2xl">Choose your workspace</h1>
              <p className="text-xs text-pb-ink-muted">
                Signed in as <span className="font-semibold text-pb-ink">{user?.email}</span>. How would you like to use KalaSetu?
              </p>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-pb-tangerine/40 bg-pb-tangerine/15 px-3 py-2 text-xs text-pb-ink">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                disabled={submittingRole}
                onClick={() => handleChooseRole("SELLER")}
                className="flex items-center gap-3 rounded-2xl border border-pb-border bg-pb-mist/70 p-3.5 text-left transition hover:border-pb-ink cursor-pointer disabled:opacity-60"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-pb-zest text-[#0c1a3d]">
                  <Store className="size-5" />
                </span>
                <div>
                  <span className="block text-sm font-bold">Artisan / Seller</span>
                  <span className="block text-xs text-pb-ink-muted">
                    Catalog crafts, get AI pricing, and manage B2B orders.
                  </span>
                </div>
              </button>

              <button
                type="button"
                disabled={submittingRole}
                onClick={() => handleChooseRole("BUYER")}
                className="flex items-center gap-3 rounded-2xl border border-pb-border bg-pb-mist/70 p-3.5 text-left transition hover:border-pb-ink cursor-pointer disabled:opacity-60"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-pb-tangerine text-[#0c1a3d]">
                  <Building2 className="size-5" />
                </span>
                <div>
                  <span className="block text-sm font-bold">Buyer</span>
                  <span className="block text-xs text-pb-ink-muted">
                    Discover verified clusters and send bulk quotation requests.
                  </span>
                </div>
              </button>
            </div>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-4">
            <h1 className="display-pb text-2xl">Sign-In Failed</h1>
            <p className="rounded-xl border border-pb-tangerine/40 bg-pb-tangerine/15 px-3 py-2.5 text-xs text-pb-ink">
              {errorMsg}
            </p>
            <PillButton variant="ink" size="sm" className="w-full justify-between" onClick={onBackHome}>
              Back to Home
            </PillButton>
          </div>
        )}
      </div>
    </div>
  );
}
