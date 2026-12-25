import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Check,
  ChevronDown,
  Inbox,
  Languages,
  LogOut,
  MessageSquare,
  Package,
  Settings,
  ShoppingBag,
  User,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import { LANGUAGES } from "../../i18n/translations.ts";
import type { Artisan, LanguageCode } from "../../types/index.ts";

interface SellerProfileDropdownProps {
  artisan: Artisan;
  productsCount: number;
  enquiriesCount: number;
  ordersCount: number;
  onNavigate: (path: string) => void;
  onOpenEnquiries: () => void;
  onOpenOrders: () => void;
  onLogout?: () => void;
}

export function SellerProfileDropdown({
  artisan,
  productsCount,
  enquiriesCount,
  ordersCount,
  onNavigate,
  onOpenEnquiries,
  onOpenOrders,
  onLogout,
}: SellerProfileDropdownProps) {
  const { availableRoles } = useAuth();
  const [open, setOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setImgError(false);
  }, [artisan.avatarUrl]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const initials =
    artisan.name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "AR";

  const go = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 items-center gap-2 rounded-full border border-pb-border bg-pb-paper pl-1.5 pr-3 text-xs font-semibold text-pb-ink shadow-xs transition-colors hover:bg-pb-mist cursor-pointer"
      >
        {artisan.avatarUrl && !imgError ? (
          <img
            src={artisan.avatarUrl}
            alt={artisan.name}
            onError={() => setImgError(true)}
            className="size-7 rounded-full object-cover border border-pb-border"
          />
        ) : (
          <span className="grid size-7 place-items-center rounded-full bg-pb-ink text-[11px] font-bold text-pb-zest">
            {initials}
          </span>
        )}
        <span className="hidden md:inline max-w-[116px] truncate">
          {artisan.name}
        </span>
        <ChevronDown
          className={`size-3.5 text-pb-ink-muted transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-[276px] origin-top-right overflow-hidden rounded-[1.5rem] border border-pb-border bg-pb-paper text-pb-ink shadow-float z-50"
        >
          {/* Header Info */}
          <div className="bg-pb-mist/80 px-4 py-3.5 border-b border-pb-border">
            <div className="flex items-center gap-3">
              {artisan.avatarUrl && !imgError ? (
                <img
                  src={artisan.avatarUrl}
                  alt={artisan.name}
                  onError={() => setImgError(true)}
                  className="size-10 shrink-0 rounded-full object-cover border border-pb-border"
                />
              ) : (
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-pb-ink text-sm font-bold text-pb-zest">
                  {initials}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-pb-ink">
                  {artisan.name}
                </p>
                <p className="text-[11px] font-semibold text-pb-ink-muted">
                  <span className="inline-block rounded-full bg-pb-zest/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-pb-ink">
                    Seller
                  </span>
                </p>
                <p className="truncate text-[11px] text-pb-ink-muted mt-0.5">
                  {artisan.businessName || artisan.cluster}
                </p>
              </div>
            </div>
            {availableRoles.includes("BUYER") && (
              <p className="mt-2.5 rounded-xl border border-pb-border bg-pb-paper px-2.5 py-1.5 text-[10px] leading-snug text-pb-ink-muted">
                You also have a Buyer account. Log out and sign in as Buyer to use it.
              </p>
            )}
          </div>

          {/* Profile */}
          <div className="p-2 space-y-0.5">
            <MenuItem
              icon={<User className="size-4" />}
              label="My Profile"
              onClick={() => go(() => onNavigate("/seller/profile"))}
            />
            <MenuItem
              icon={<Package className="size-4" />}
              label="My Products"
              badge={productsCount}
              onClick={() => go(() => onNavigate("/seller/products"))}
            />
          </div>

          <hr className="border-pb-border mx-3" />

          {/* Seller Operations */}
          <div className="p-2 space-y-0.5">
            <MenuItem
              icon={<Inbox className="size-4" />}
              label="Buyer Enquiries"
              badge={enquiriesCount}
              onClick={() => go(onOpenEnquiries)}
            />
            <MenuItem
              icon={<ShoppingBag className="size-4" />}
              label="My Orders"
              badge={ordersCount}
              onClick={() => go(onOpenOrders)}
            />
            <MenuItem
              icon={<MessageSquare className="size-4" />}
              label="Messages"
              onClick={() => go(() => onNavigate("/seller/messages"))}
            />
            <MenuItem
              icon={<ShoppingBag className="size-4" />}
              label="My Sent Quotations"
              onClick={() => go(() => onNavigate("/marketplace/quotations"))}
            />
            <MenuItem
              icon={<BarChart3 className="size-4" />}
              label="Sales Analytics"
              onClick={() => go(() => onNavigate("/seller/analytics"))}
            />
          </div>

          <hr className="border-pb-border mx-3" />

          {/* Settings & Logout */}
          <div className="p-2 space-y-0.5">
            <MenuItem
              icon={<Settings className="size-4" />}
              label="Account Settings"
              onClick={() => go(() => onNavigate("/seller/settings"))}
            />
            {onLogout && (
              <button
                type="button"
                role="menuitem"
                onClick={() => go(onLogout)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400 transition-colors hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
              >
                <LogOut className="size-4" />
                <span>Log Out</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function SellerLanguageDropdown({
  language,
  onSelectLanguage,
}: {
  language: LanguageCode;
  onSelectLanguage: (lang: LanguageCode) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="Select language"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 items-center gap-2 rounded-full border border-pb-border bg-pb-paper px-3.5 text-xs font-semibold text-pb-ink shadow-xs transition-colors hover:bg-pb-mist cursor-pointer"
      >
        <Languages className="size-3.5 text-pb-ink-muted" />
        <span>{current.nativeLabel}</span>
        <ChevronDown
          className={`size-3.5 text-pb-ink-muted transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute right-0 mt-2 w-44 origin-top-right overflow-hidden rounded-2xl border border-pb-border bg-pb-paper p-1.5 text-pb-ink shadow-float z-50"
        >
          {LANGUAGES.map((l) => {
            const active = l.code === language;
            return (
              <button
                key={l.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onSelectLanguage(l.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-pb-ink text-pb-paper"
                    : "text-pb-ink hover:bg-pb-mist"
                }`}
              >
                <span>
                  {l.nativeLabel}{" "}
                  <span
                    className={`font-normal ${
                      active ? "text-pb-paper/75" : "text-pb-ink-muted"
                    }`}
                  >
                    ({l.englishName})
                  </span>
                </span>
                {active && <Check className="size-3.5 text-pb-zest" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MenuItem({
  icon,
  label,
  badge,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  badge?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium text-pb-ink transition-colors hover:bg-pb-mist cursor-pointer"
    >
      <span className="flex items-center gap-3">
        <span className="text-pb-ink-muted">{icon}</span>
        <span>{label}</span>
      </span>
      {badge && badge > 0 ? (
        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-pb-zest text-[#0c1a3d] text-[10px] font-bold flex items-center justify-center">
          {badge}
        </span>
      ) : null}
    </button>
  );
}
