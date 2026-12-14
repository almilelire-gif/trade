import { cn } from "@/lib/utils";
import type { Tone } from "@/lib/humanize";

const TONES: Record<Tone, string> = {
  bull: "bg-bull-strong/15 text-bull",
  bear: "bg-bear-strong/15 text-bear",
  warn: "bg-warn/15 text-warn",
  brand: "bg-brand/15 text-brand-text",
  neutral: "bg-hover text-muted",
};

/** Etiqueta de estado suave, en lenguaje natural ("Subiendo fuerte", "Clave"…). */
export function Tag({ tone = "neutral", children, className, title }: { tone?: Tone; children: React.ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={cn("inline-flex h-[22px] shrink-0 items-center gap-1 whitespace-nowrap rounded px-2 text-[11px] font-medium", TONES[tone], className)}>
      {children}
    </span>
  );
}
