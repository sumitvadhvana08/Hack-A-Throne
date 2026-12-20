import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { gsap, MEDIA, MOTION } from "../../lib/gsapSetup.ts";

type Variant = "ink" | "zest" | "tangerine" | "glass";

const variants: Record<Variant, { base: string; fill: string; chip: string }> = {
  ink: {
    base: "bg-pb-ink text-pb-paper",
    fill: "bg-pb-ink-soft",
    chip: "bg-pb-zest text-[#0c1a3d]",
  },
  zest: {
    base: "bg-pb-zest text-[#0c1a3d] hover:text-pb-paper",
    fill: "bg-pb-ink",
    chip: "bg-[#0c1a3d] text-pb-zest",
  },
  tangerine: {
    base: "bg-pb-tangerine text-[#0c1a3d] hover:text-pb-paper",
    fill: "bg-pb-ink",
    chip: "bg-pb-paper text-pb-ink",
  },
  glass: {
    base: "pallet-glass text-pb-ink",
    fill: "bg-pb-paper",
    chip: "bg-pb-ink text-pb-paper",
  },
};

interface PillButtonProps {
  children: ReactNode;
  variant?: Variant;
  className?: string;
  size?: "md" | "sm";
  href?: string;
  type?: "button" | "submit";
  onClick?: () => void;
}

export function PillButton({
  children,
  variant = "ink",
  className = "",
  size = "md",
  href,
  type = "button",
  onClick,
}: PillButtonProps) {
  const v = variants[variant];
  const classes = [
    "group relative inline-flex shrink-0 items-center gap-3 overflow-hidden rounded-full font-semibold cursor-pointer",
    "transition-[transform,color] duration-300 ease-out hover:scale-[1.03] active:scale-[0.98]",
    size === "md" ? "py-2 pl-6 pr-2 text-sm md:text-base" : "py-1.5 pl-4 pr-1.5 text-sm",
    v.base,
    className,
  ].join(" ");

  const inner = (
    <>
      <span
        aria-hidden="true"
        className={`absolute inset-0 origin-left scale-x-0 rounded-full transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-x-100 ${v.fill}`}
      />
      <span className="relative whitespace-nowrap">{children}</span>
      <span
        aria-hidden="true"
        className={`relative grid place-items-center overflow-hidden rounded-full ${
          size === "md" ? "size-9 md:size-10" : "size-8"
        } ${v.chip}`}
      >
        <ArrowUpRight className="size-4 transition-transform duration-300 ease-out group-hover:-translate-y-6 group-hover:translate-x-6" />
        <ArrowUpRight className="absolute size-4 -translate-x-6 translate-y-6 transition-transform duration-300 ease-out group-hover:translate-x-0 group-hover:translate-y-0" />
      </span>
    </>
  );

  if (href !== undefined) {
    return (
      <a href={href} onClick={onClick} className={classes}>
        {inner}
      </a>
    );
  }
  return (
    <button type={type} onClick={onClick} className={classes}>
      {inner}
    </button>
  );
}

interface SplitHeadlineProps {
  lines: string[];
  as?: "h1" | "h2" | "h3";
  id?: string;
  className?: string;
  ghost?: boolean;
  playOnLoad?: boolean;
  delay?: number;
}

export function SplitHeadline({
  lines,
  as = "h2",
  id,
  className = "",
  ghost = true,
  playOnLoad = false,
  delay = 0,
}: SplitHeadlineProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  const Tag = as;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add(`not all and ${MEDIA.reduce}`, () => {
        const inners = el.querySelectorAll("[data-line]");
        const ghosts = el.querySelectorAll("[data-ghost]");
        const tl = gsap.timeline({
          delay,
          scrollTrigger: playOnLoad
            ? undefined
            : { trigger: el, start: "top 88%", toggleActions: "play none none reverse" },
        });
        tl.from(inners, {
          yPercent: 110,
          duration: MOTION.revealDuration,
          ease: MOTION.revealEase,
          stagger: 0.12,
        });
        if (ghosts.length) {
          tl.fromTo(
            ghosts,
            { yPercent: 125, x: 0, opacity: 0.6 },
            { yPercent: -12, x: 6, duration: 1.3, ease: "power4.out", stagger: 0.12 },
            0.14
          ).to(ghosts, { opacity: 0, duration: 0.9, ease: "power2.out", stagger: 0.08 }, 0.8);
        }
      });
    }, el);
    return () => ctx.revert();
  }, [delay, playOnLoad]);

  return (
    <Tag ref={ref} id={id} aria-label={lines.join(" ")} className={`display-pb text-balance ${className}`}>
      {lines.map((line, i) => (
        <span key={i} aria-hidden="true" className="relative block overflow-hidden pb-[0.08em]">
          <span data-line className="block will-change-transform">
            {line}
          </span>
          {ghost && (
            <span
              data-ghost
              className="ghost-line pointer-events-none absolute inset-x-0 top-0 block opacity-0"
            >
              {line}
            </span>
          )}
        </span>
      ))}
    </Tag>
  );
}
