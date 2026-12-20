import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export interface LandingMotionOptions {
  root: HTMLElement;
  problemSection: HTMLElement | null;
  showcaseSection: HTMLElement | null;
  heroVisual: HTMLElement | null;
  onProblemStage: (stage: number) => void;
  onShowcaseStage: (stage: number) => void;
  onShowcaseProgress: (progress: number) => void;
}

/**
 * Sets up GSAP ScrollTrigger choreography for the Crafted Futures landing page.
 * Returns a clean teardown function that reverts all contexts and ScrollTriggers.
 */
export function initLandingMotion({
  root,
  problemSection,
  showcaseSection,
  heroVisual,
  onProblemStage,
  onShowcaseStage,
  onShowcaseProgress,
}: LandingMotionOptions): () => void {
  if (typeof window === "undefined") return () => {};
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return () => {};

  const ctx = gsap.context(() => {
    const mm = gsap.matchMedia();

    // Subtle scroll-linked parallax on the hero focal frame
    if (heroVisual) {
      gsap.to(heroVisual, {
        yPercent: -6,
        scale: 1.03,
        ease: "none",
        scrollTrigger: {
          trigger: heroVisual,
          start: "top 15%",
          end: "bottom top",
          scrub: 0.8,
        },
      });
    }

    // Desktop pinned storytelling (mobile uses crisp stacked editorial cards)
    mm.add("(min-width: 1024px)", () => {
      if (problemSection) {
        ScrollTrigger.create({
          trigger: problemSection,
          start: "top top",
          end: "+=190%",
          pin: true,
          scrub: 0.5,
          anticipatePin: 1,
          onUpdate: (self) => {
            const p = self.progress;
            if (p < 0.34) onProblemStage(0);
            else if (p < 0.68) onProblemStage(1);
            else onProblemStage(2);
          },
        });
      }

      if (showcaseSection) {
        ScrollTrigger.create({
          trigger: showcaseSection,
          start: "top top",
          end: "+=300%",
          pin: true,
          scrub: 0.4,
          anticipatePin: 1,
          onUpdate: (self) => {
            const p = self.progress;
            onShowcaseProgress(p);
            const idx = Math.min(5, Math.floor(p * 6));
            onShowcaseStage(idx);
          },
        });
      }
    });

    // Subtle scroll-in reveals for editorial sections marked with [data-cf-reveal]
    const reveals = root.querySelectorAll<HTMLElement>("[data-cf-reveal]");
    reveals.forEach((el) => {
      gsap.fromTo(
        el,
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        }
      );
    });
  }, root);

  return () => {
    ctx.revert();
    ScrollTrigger.getAll().forEach((st) => st.kill());
  };
}
