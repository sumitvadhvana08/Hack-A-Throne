import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PROMO_SLIDES } from "./buyerData.ts";

interface PromotionalCarouselProps {
  onNavigate: (path: string) => void;
}

export function PromotionalCarousel(_props: PromotionalCarouselProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = PROMO_SLIDES.length;

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, count]);

  const goPrev = () => setIndex((i) => (i - 1 + count) % count);
  const goNext = () => setIndex((i) => (i + 1) % count);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 45) {
      if (delta > 0) goPrev();
      else goNext();
    }
  };

  const slide = PROMO_SLIDES[index];

  return (
    <section
      aria-label="Featured collections"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full overflow-hidden bg-[#0c1a3d]"
    >
      <div className="relative h-[52svh] min-h-[320px] max-h-[440px] w-full">
        {/* Full-bleed Background Photography */}
        <img
          key={slide.id}
          src={slide.image}
          alt={slide.imageAlt}
          className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500"
        />

        {/* Readability Gradient Overlay (strong on left for text, clear on right for craft photo) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0c1a3d]/90 via-[#0c1a3d]/60 to-[#0c1a3d]/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0c1a3d]/55 to-transparent"
        />

        {/* Foreground Content aligned with navbar container */}
        <div className="relative z-10 mx-auto flex h-full max-w-[1440px] items-center px-6 sm:px-14 lg:px-16">
          <div className="flex max-w-xl flex-col gap-3.5 text-white">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
                <span aria-hidden="true" className="size-2 rounded-full bg-pb-tangerine" />
                {slide.eyebrow}
              </span>
              <span className="rounded-full bg-pb-zest px-3 py-1 text-[11px] font-bold text-[#0c1a3d]">
                {slide.highlight}
              </span>
            </div>

            <h1 className="display-pb text-[clamp(1.85rem,3.6vw,3.15rem)] text-white drop-shadow-sm">
              {slide.title}
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-white/85 sm:text-[15px]">
              {slide.description}
            </p>
          </div>
        </div>

        {/* Bottom Caption & Slide Dots */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3.5 z-20 mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-6 sm:px-14 lg:px-16">
          <span className="hidden sm:inline-flex rounded-full border border-white/20 bg-[#0c1a3d]/45 px-3.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-md">
            {slide.caption}
          </span>

          <div
            className="pointer-events-auto ml-auto flex items-center gap-2 rounded-full border border-white/20 bg-[#0c1a3d]/45 px-3 py-1.5 backdrop-blur-md"
            role="tablist"
            aria-label="Carousel slides"
          >
            {PROMO_SLIDES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Show slide ${i + 1}: ${s.title}`}
                onClick={() => setIndex(i)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  i === index
                    ? "w-6 bg-pb-zest"
                    : "w-2 bg-white/45 hover:bg-white/75"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Edge Prev / Next Controls (kept clear of foreground text) */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous slide"
          className="hidden sm:grid absolute left-3 top-1/2 z-20 size-9 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-[#0c1a3d]/40 text-white backdrop-blur-md transition-colors hover:bg-[#0c1a3d]/70 cursor-pointer"
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next slide"
          className="hidden sm:grid absolute right-3 top-1/2 z-20 size-9 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-[#0c1a3d]/40 text-white backdrop-blur-md transition-colors hover:bg-[#0c1a3d]/70 cursor-pointer"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
    </section>
  );
}
