import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PillButton } from "../landing/PalletUI.tsx";
import { PROMO_SLIDES } from "./buyerData.ts";

interface PromotionalCarouselProps {
  onNavigate: (path: string) => void;
}

export function PromotionalCarousel({ onNavigate }: PromotionalCarouselProps) {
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
      className="relative"
    >
      <div
        className={`relative overflow-hidden rounded-[24px] border border-pb-border bg-gradient-to-br ${slide.surfaceClass} shadow-card transition-colors duration-500`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] items-stretch min-h-[340px] lg:min-h-[380px]">
          {/* Left Editorial Copy */}
          <div className="relative z-10 flex flex-col justify-center gap-4 px-6 py-8 sm:px-10 lg:px-12 lg:py-10">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full bg-pb-paper/85 backdrop-blur-sm border border-pb-border px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-pb-ink">
                <span aria-hidden="true" className="size-2 rounded-full bg-pb-tangerine" />
                {slide.eyebrow}
              </span>
              <span className="rounded-full bg-pb-zest px-3 py-1 text-[11px] font-bold text-[#0c1a3d]">
                {slide.highlight}
              </span>
            </div>

            <h1 className="display-pb text-[clamp(2rem,4vw,3.25rem)] text-pb-ink max-w-xl">
              {slide.title}
            </h1>

            <p className="text-sm sm:text-base leading-relaxed text-pb-ink-muted max-w-lg">
              {slide.description}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <PillButton
                variant="zest"
                onClick={() => onNavigate(slide.primaryPath)}
              >
                {slide.primaryCta}
              </PillButton>
              <PillButton
                variant="glass"
                onClick={() => onNavigate(slide.secondaryPath)}
              >
                {slide.secondaryCta}
              </PillButton>
            </div>
          </div>

          {/* Right Craft Photography */}
          <div className="relative min-h-[240px] lg:min-h-full overflow-hidden">
            <img
              key={slide.id}
              src={slide.image}
              alt={slide.imageAlt}
              className="h-full w-full object-cover transition-transform duration-700"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0c1a3d]/55 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0c1a3d]/10 lg:via-transparent lg:to-transparent"
            />
            <span className="pallet-glass absolute bottom-4 left-4 right-4 sm:right-auto rounded-full px-4 py-2 text-xs font-semibold text-pb-ink shadow-card">
              {slide.caption}
            </span>
          </div>
        </div>

        {/* Prev / Next Controls */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous slide"
          className="hidden sm:grid absolute left-3 top-1/2 -translate-y-1/2 z-20 size-10 place-items-center rounded-full bg-pb-paper/85 hover:bg-pb-paper border border-pb-border text-pb-ink shadow-card backdrop-blur-sm transition-transform hover:scale-105 cursor-pointer"
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next slide"
          className="hidden sm:grid absolute right-3 top-1/2 -translate-y-1/2 z-20 size-10 place-items-center rounded-full bg-pb-paper/85 hover:bg-pb-paper border border-pb-border text-pb-ink shadow-card backdrop-blur-sm transition-transform hover:scale-105 cursor-pointer"
        >
          <ChevronRight className="size-5" />
        </button>

        {/* Slide Indicator Dots */}
        <div
          className="absolute bottom-4 right-5 z-20 hidden sm:flex items-center gap-2 rounded-full bg-pb-paper/75 backdrop-blur-sm border border-pb-border px-3 py-1.5"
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
                  ? "w-6 bg-[#0c1a3d] dark:bg-pb-zest"
                  : "w-2 bg-pb-ink-muted/40 hover:bg-pb-ink-muted"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Mobile Dots */}
      <div className="mt-3 flex sm:hidden items-center justify-center gap-2">
        {PROMO_SLIDES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-label={`Show slide ${i + 1}`}
            onClick={() => setIndex(i)}
            className={`h-2 rounded-full transition-all cursor-pointer ${
              i === index ? "w-6 bg-pb-ink" : "w-2 bg-pb-ink-muted/40"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
