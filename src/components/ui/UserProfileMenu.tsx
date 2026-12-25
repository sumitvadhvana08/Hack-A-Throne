import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ClipboardList,
  Heart,
  LayoutDashboard,
  LogOut,
  User,
} from "lucide-react";
import type { AuthUser } from "../../lib/authApi.ts";
import type { UserRole } from "../../types/index.ts";

interface UserProfileMenuProps {
  user: AuthUser | null;
  role: UserRole;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}

export function UserProfileMenu({
  user,
  role,
  onNavigate,
  onLogout,
}: UserProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  const displayName =
    user?.fullName?.trim() ||
    user?.email?.split("@")[0] ||
    (role === "buyer" ? "Buyer" : role === "admin" ? "Admin" : "Artisan");

  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join("") || "KS";

  const go = (path: string) => {
    setOpen(false);
    onNavigate(path);
  };

  const dashboardPath =
    role === "buyer"
      ? "/buyer/dashboard"
      : role === "admin"
        ? "/admin"
        : "/seller/dashboard";

  const profilePath =
    role === "buyer"
      ? "/buyer/profile"
      : role === "admin"
        ? "/admin"
        : "/seller/profile";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 items-center gap-2 rounded-full border border-pb-border bg-pb-paper pl-1.5 pr-3 text-xs font-semibold text-pb-ink shadow-xs transition-colors hover:bg-pb-mist cursor-pointer"
      >
        <span className="grid size-7 place-items-center rounded-full bg-pb-ink text-[11px] font-bold text-pb-zest">
          {initials}
        </span>
        <span className="hidden sm:inline max-w-[120px] truncate">{displayName}</span>
        <ChevronDown
          className={`size-3.5 text-pb-ink-muted transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 origin-top-right overflow-hidden rounded-2xl border border-pb-border bg-pb-paper text-pb-ink shadow-float z-50"
        >
          <div className="border-b border-pb-border bg-pb-mist/80 px-4 py-3">
            <p className="truncate text-sm font-bold text-pb-ink">{displayName}</p>
            {user?.email && (
              <p className="truncate text-[11px] text-pb-ink-muted">{user.email}</p>
            )}
            <span className="mt-1 inline-block rounded-full bg-pb-zest/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-pb-ink">
              {role === "seller" ? "Seller" : role === "buyer" ? "Buyer" : role === "admin" ? "Admin" : role}
            </span>
            {(() => {
              const otherRole =
                role === "buyer" && user?.availableRoles?.includes("SELLER")
                  ? "Seller"
                  : role === "seller" && user?.availableRoles?.includes("BUYER")
                    ? "Buyer"
                    : null;
              return otherRole ? (
                <p className="mt-2 rounded-xl border border-pb-border bg-pb-paper px-2.5 py-1.5 text-[10px] leading-snug text-pb-ink-muted">
                  You also have a {otherRole} account. Log out and sign in as {otherRole} to use it.
                </p>
              ) : null;
            })()}
          </div>

          <div className="p-1.5 space-y-0.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => go(dashboardPath)}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-pb-ink hover:bg-pb-mist cursor-pointer"
            >
              <LayoutDashboard className="size-4 text-pb-ink-muted" />
              {role === "buyer" ? "Marketplace" : role === "admin" ? "Admin Console" : "Dashboard"}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => go(profilePath)}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-pb-ink hover:bg-pb-mist cursor-pointer"
            >
              <User className="size-4 text-pb-ink-muted" />
              My profile
            </button>
            {role === "buyer" && (
              <>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => go("/buyer/saved")}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-pb-ink hover:bg-pb-mist cursor-pointer"
                >
                  <Heart className="size-4 text-pb-ink-muted" />
                  Saved
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => go("/buyer/quotations")}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-pb-ink hover:bg-pb-mist cursor-pointer"
                >
                  <ClipboardList className="size-4 text-pb-ink-muted" />
                  Quotations
                </button>
              </>
            )}
          </div>

          <div className="border-t border-pb-border p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-pb-tangerine hover:bg-pb-tangerine/10 cursor-pointer"
            >
              <LogOut className="size-4" />
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
