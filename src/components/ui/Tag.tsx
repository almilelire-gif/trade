import { cn } from "@/lib/utils";
import type { Tone } from "@/lib/humanize";

const TONES: Record<Tone, string> = {
  bull: "bg-bull/10 text-emerald-400",
  bear: "bg-bear/10 text-red-400",
  warn: "bg-warn/10 text-amber-400",
  brand: "bg-brand/10 text-blue-400",
  neutral: "bg-white/5 text-muted",
};

/** Etiqueta de estado suave, en lenguaje natural ("Subiendo fuerte", "Clave"…). */
export function Tag({ tone = "neutral", children, className, title }: { tone?: Tone; children: React.ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={cn("inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[11px] font-medium", TONES[tone], className)}>
      {children}
    </span>
  );
}
