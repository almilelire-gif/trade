import { cn } from "@/lib/utils";
import type { DataQuality } from "@/lib/types";

type Tone = "neutral" | "bull" | "bear" | "warn" | "brand" | "dim";

const TONES: Record<Tone, string> = {
  neutral: "border-line bg-elevated text-muted",
  bull: "border-bull/30 bg-bull/10 text-bull",
  bear: "border-bear/30 bg-bear/10 text-bear",
  warn: "border-warn/30 bg-warn/10 text-warn",
  brand: "border-brand/30 bg-brand/10 text-[#60a5fa]",
  dim: "border-transparent bg-transparent text-dim",
};

export function Badge({ tone = "neutral", className, children, title }: { tone?: Tone; className?: string; children: React.ReactNode; title?: string }) {
  return (
    <span
      title={title}
      className={cn("inline-flex h-5 shrink-0 items-center gap-1 rounded border px-1.5 text-[10px] font-semibold uppercase tracking-wider", TONES[tone], className)}
    >
      {children}
    </span>
  );
}

const QUALITY: Record<DataQuality | "demo", { label: string; tone: Tone; hint: string }> = {
  live: { label: "LIVE", tone: "bull", hint: "Dato en tiempo real" },
  delayed: { label: "DIFERIDO", tone: "brand", hint: "Dato real con retraso (1-15 min)" },
  cached: { label: "CACHÉ", tone: "warn", hint: "Último dato real conocido; la fuente no responde ahora" },
  simulated: { label: "SIMULADO", tone: "dim", hint: "Sin fuente real disponible: simulador realista" },
  demo: { label: "DEMO", tone: "warn", hint: "Contenido de demostración generado automáticamente" },
};

/** Etiqueta honesta de procedencia del dato. */
export function QualityBadge({ quality, source, className }: { quality: DataQuality | "demo"; source?: string; className?: string }) {
  const q = QUALITY[quality];
  return (
    <Badge tone={q.tone} className={cn(quality === "simulated" && "border-line", className)} title={`${q.hint}${source ? ` · Fuente: ${source}` : ""}`}>
      {quality === "live" && <span className="h-1.5 w-1.5 rounded-full bg-bull" />}
      {q.label}
    </Badge>
  );
}
