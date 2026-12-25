import kalasetuLogo from "../../assets/images/kalasetu-logo.png";

export function BrandMark({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <img
      src={kalasetuLogo}
      alt="KalaSetu"
      draggable={false}
      className={`${className} shrink-0 object-contain select-none`}
    />
  );
}
