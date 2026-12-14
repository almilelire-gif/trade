import { cn } from "@/lib/utils";

/** Isotipo de Pulso: tres barras de volumen. */
export function BrandMark({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} className={cn("shrink-0", className)} aria-hidden>
      <rect x="1" y="9" width="4" height="7" fill="currentColor" />
      <rect x="6" y="0" width="4" height="16" fill="currentColor" />
      <rect x="11" y="5" width="4" height="11" fill="currentColor" />
    </svg>
  );
}

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5 text-fg", className)}>
      <BrandMark size={16} />
      <span className="text-[17px] font-semibold text-strong">Pulso</span>
    </span>
  );
}
