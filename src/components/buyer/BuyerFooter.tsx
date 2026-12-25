import { BrandMark } from "../ui/BrandMark.tsx";

interface BuyerFooterProps {
  onNavigate: (path: string) => void;
  basePath?: "/buyer" | "/marketplace";
}

export function BuyerFooter({ onNavigate, basePath = "/buyer" }: BuyerFooterProps) {
  return (
    <footer className="mt-12 w-full bg-[#0c1a3d] text-white relative overflow-hidden">
      {/* Subtle handcrafted diamond line accent motif */}
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-[#0c1a3d] via-pb-zest to-[#0c1a3d] opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-10 size-72 rounded-full bg-pb-zest/5 blur-3xl"
      />

      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          {/* Column 1: KalaSetu */}
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => onNavigate(basePath === "/marketplace" ? "/marketplace/explore" : "/buyer/dashboard")}
              className="inline-flex items-center gap-2.5 cursor-pointer"
            >
              <BrandMark className="size-9" />
              <div className="text-left leading-tight">
                <p className="text-lg font-bold tracking-tight text-white">KalaSetu</p>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-pb-zest">
                  B2B Marketplace
                </p>
              </div>
            </button>
            <p className="max-w-sm text-sm leading-relaxed text-white/70">
              KalaSetu connects Indian artisans with businesses worldwide, enabling direct access to authentic handcrafted products and sustainable livelihood opportunities.
            </p>
            <div className="flex items-center gap-2 pt-1">
              {["IG", "LI", "X", "YT"].map((label) => (
                <span
                  key={label}
                  className="grid size-8 place-items-center rounded-full border border-white/15 bg-white/5 text-[11px] font-bold text-white/80"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>

          {/* Column 2: Marketplace */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-pb-zest mb-4">
              Marketplace
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <FooterLink label="Explore Marketplace" onClick={() => onNavigate(`${basePath}/explore`)} />
              <FooterLink label="All Categories" onClick={() => onNavigate(`${basePath}/categories`)} />
              <FooterLink label="Featured Products" onClick={() => onNavigate(`${basePath}/explore`)} />
              <FooterLink label="Discover Artisans" onClick={() => onNavigate(`${basePath}/artisans`)} />
            </ul>
          </div>

          {/* Column 3: Buyer Services */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-pb-zest mb-4">
              Buyer Services
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <FooterLink label="My Orders" onClick={() => onNavigate(`${basePath}/orders`)} />
              <FooterLink label="My Quotations" onClick={() => onNavigate(`${basePath}/quotations`)} />
              <FooterLink label="Saved Products" onClick={() => onNavigate(`${basePath}/saved`)} />
              <FooterLink label="Messages" onClick={() => onNavigate(`${basePath}/messages`)} />
            </ul>
          </div>

          {/* Column 4: Support */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-pb-zest mb-4">
              Support
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <FooterLink label="About KalaSetu" onClick={() => onNavigate("/")} />
              <FooterLink label="Contact Us" onClick={() => onNavigate(`${basePath}/messages`)} />
              <FooterLink label="Help Center" onClick={() => onNavigate(`${basePath}/settings`)} />
              <FooterLink label="FAQs" onClick={() => onNavigate(`${basePath}/categories`)} />
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-white/60">
          <p>© 2026 KalaSetu. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate("/")}
              className="hover:text-pb-zest transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <span aria-hidden="true" className="text-white/25">|</span>
            <button
              type="button"
              onClick={() => onNavigate("/")}
              className="hover:text-pb-zest transition-colors cursor-pointer"
            >
              Terms of Use
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="hover:text-white transition-colors cursor-pointer"
      >
        {label}
      </button>
    </li>
  );
}
