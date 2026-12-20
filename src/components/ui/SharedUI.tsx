import { useRef, useState } from "react";
import { motion } from "framer-motion";

export function MagneticButton({
  children,
  onClick,
  className = "",
  type = "button",
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  function handleMove(e: React.MouseEvent<HTMLButtonElement>) {
    if (window.matchMedia("(pointer: coarse)").matches || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
    const y = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
    setPos({ x, y });
  }

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos({ x: 0, y: 0 })}
      animate={{ x: pos.x, y: pos.y }}
      transition={{ type: "spring", stiffness: 280, damping: 20 }}
      whileTap={{ scale: 0.98 }}
      className={className}
    >
      {children}
    </motion.button>
  );
}

export function StatusLabel({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    new: { label: "New Enquiry", cls: "text-brand bg-brand-soft" },
    countered: { label: "Countered", cls: "text-amber-800 bg-amber-50" },
    accepted: { label: "Accepted", cls: "text-success bg-emerald-50" },
    declined: { label: "Declined", cls: "text-ink-muted bg-panel" },
    confirmed: { label: "Confirmed", cls: "text-brand bg-brand-soft" },
    in_production: { label: "In Production", cls: "text-amber-800 bg-amber-50" },
    shipped: { label: "Shipped", cls: "text-indigo-800 bg-indigo-50" },
    completed: { label: "Completed", cls: "text-success bg-emerald-50" },
    verified: { label: "Verified (Demo)", cls: "text-success bg-emerald-50" },
    pending: { label: "Pending Review", cls: "text-amber-800 bg-amber-50" },
    standard: { label: "Standard", cls: "text-ink-muted bg-panel" },
    published: { label: "Published", cls: "text-success bg-emerald-50" },
    draft: { label: "Draft", cls: "text-ink-muted bg-panel" },
    out_of_stock: { label: "Sold Out", cls: "text-red-700 bg-red-50" },
  };
  const info = map[status] || { label: status.replace("_", " "), cls: "text-ink-muted bg-panel" };
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${info.cls}`}>
      {info.label}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="soft-card p-10 text-center flex flex-col items-center justify-center gap-3">
      <p className="text-base font-semibold text-ink">{title}</p>
      <p className="text-sm text-ink-muted max-w-md">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
