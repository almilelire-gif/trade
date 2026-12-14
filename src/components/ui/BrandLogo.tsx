import { useId } from "react";
import { cn } from "@/lib/utils";

/** Isotipo de Pulso: radar de mercado + línea de pulso. */
export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={cn("shrink-0", className)} aria-hidden>
      <defs>
        <linearGradient id={`pg${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3B82F6" />
          <stop offset="1" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#pg${id})`} />
      <circle cx="16" cy="16" r="10.5" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="1.4" />
      <circle cx="16" cy="16" r="6" fill="none" stroke="#fff" strokeOpacity=".32" strokeWidth="1.4" />
      <path d="M4.5 17h5.5l2.4-5.2 3.9 9.6 3.1-7.4 1.6 3H27.5" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <BrandMark size={30} />
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-semibold tracking-tight text-fg">Pulso</span>
        <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-dim">Mercados</span>
      </span>
    </span>
  );
}
