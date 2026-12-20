import { Moon, Sun } from "lucide-react";

export type ThemeMode = "light" | "dark";

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
  className?: string;
}

export function ThemeToggle({ theme, onToggle, className = "" }: ThemeToggleProps) {
  const isDark = theme === "dark";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`inline-flex size-9 items-center justify-center rounded-full border border-hairline bg-surface text-ink transition-all duration-200 hover:scale-105 hover:bg-panel cursor-pointer ${className}`}
    >
      {isDark ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4 text-ink" />}
    </button>
  );
}
