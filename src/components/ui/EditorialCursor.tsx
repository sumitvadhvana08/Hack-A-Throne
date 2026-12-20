import { useEffect, useState } from "react";
import { motion } from "framer-motion";

/**
 * Subtle desktop-only editorial cursor follower.
 * Automatically disables on touch devices and respects prefers-reduced-motion.
 */
export function EditorialCursor() {
  const [enabled, setEnabled] = useState(false);
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [isPointer, setIsPointer] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      const target = e.target as HTMLElement | null;
      const labelled = target?.closest("[data-cursor]") as HTMLElement | null;
      setHoverLabel(labelled?.getAttribute("data-cursor") || null);
      const interactive = target?.closest("button, a, input, select, [role='button']");
      setIsPointer(Boolean(interactive || labelled));
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[80] mix-blend-normal"
      animate={{
        x: pos.x - (hoverLabel ? 36 : isPointer ? 18 : 8),
        y: pos.y - (hoverLabel ? 36 : isPointer ? 18 : 8),
        width: hoverLabel ? 72 : isPointer ? 36 : 16,
        height: hoverLabel ? 72 : isPointer ? 36 : 16,
      }}
      transition={{ type: "spring", stiffness: 360, damping: 28, mass: 0.4 }}
    >
      <div
        className={`w-full h-full rounded-full flex items-center justify-center transition-colors duration-200 ${
          hoverLabel
            ? "bg-cf-ink text-white text-[10px] font-semibold tracking-wider uppercase shadow-lg"
            : isPointer
              ? "border border-cf-ink/50 bg-cf-blue/10 backdrop-blur-[2px]"
              : "bg-cf-ink/75"
        }`}
      >
        {hoverLabel}
      </div>
    </motion.div>
  );
}
