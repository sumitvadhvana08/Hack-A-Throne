export function BrandMark({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="9" fill="#477FE8" />
      <path
        d="M8.5 21.5C11.5 14 20.5 14 23.5 21.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M11 11.5H21"
        stroke="#C5F36B"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="11.5" r="2.2" fill="#FFFFFF" />
    </svg>
  );
}
