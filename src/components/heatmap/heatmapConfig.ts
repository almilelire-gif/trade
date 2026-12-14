import type { AssetQuote, SectorId } from "@/lib/types";
import { amberScale, blueScale, divergingColor } from "@/lib/colors";
import { formatMultiple, formatPct } from "@/lib/format";

export type ColorMetric = "1d" | "1w" | "1m" | "news" | "rvol";
export type SizeMetric = "mcap" | "volume";
export type SizeScale = "balanced" | "linear";
export type Category = "all" | "stocks" | "crypto" | "tech" | "semis" | "finance" | "energy" | "health" | "macro";

export const COLOR_OPTIONS: { value: ColorMetric; label: string }[] = [
  { value: "1d", label: "Cambio hoy" },
  { value: "1w", label: "Cambio semana" },
  { value: "1m", label: "Cambio mes" },
  { value: "news", label: "Popularidad" },
  { value: "rvol", label: "Actividad" },
];

/** Explicación en una línea de lo que se está viendo. */
export const COLOR_HINT: Record<ColorMetric, string> = {
  "1d": "Color = subida o bajada de hoy",
  "1w": "Color = subida o bajada de los últimos 7 días",
  "1m": "Color = subida o bajada del último mes",
  news: "Color = cuántas noticias y comentarios hay hoy",
  rvol: "Color = cuánto se negocia hoy frente a lo normal",
};

export const CATEGORY_OPTIONS: { value: Category; label: string; sectors: SectorId[] }[] = [
  { value: "all", label: "Todo", sectors: ["tech", "semis", "finance", "energy", "health", "crypto-l1", "defi", "macro"] },
  { value: "stocks", label: "Acciones", sectors: ["tech", "semis", "finance", "energy", "health"] },
  { value: "crypto", label: "Cripto", sectors: ["crypto-l1", "defi"] },
  { value: "tech", label: "Tecnología", sectors: ["tech", "semis"] },
  { value: "finance", label: "Finanzas", sectors: ["finance"] },
  { value: "energy", label: "Energía", sectors: ["energy"] },
  { value: "health", label: "Salud", sectors: ["health"] },
  { value: "macro", label: "Índices y materias primas", sectors: ["macro"] },
];

export function sectorsFor(c: Category): SectorId[] {
  return CATEGORY_OPTIONS.find((o) => o.value === c)?.sectors ?? CATEGORY_OPTIONS[0].sectors;
}

const RANGE: Record<"1d" | "1w" | "1m", number> = { "1d": 3, "1w": 8, "1m": 15 };

export function metricValue(q: AssetQuote, m: ColorMetric, news: Record<string, number>): number {
  switch (m) {
    case "1d":
      return q.change1d;
    case "1w":
      return q.change1w;
    case "1m":
      return q.change1m;
    case "rvol":
      return q.relVolume;
    case "news":
      return news[q.symbol] ?? 0;
  }
}

export function metricLabel(v: number, m: ColorMetric): string {
  if (m === "rvol") return v ? formatMultiple(v) : "—";
  if (m === "news") return v === 1 ? "1 noticia" : `${v} noticias`;
  return formatPct(v, 2);
}

export function colorFor(q: AssetQuote, m: ColorMetric, news: Record<string, number>, maxNews: number): string {
  const v = metricValue(q, m, news);
  if (m === "rvol") return q.relVolume ? amberScale((v - 0.6) / 2) : "#1b1e2a";
  if (m === "news") return blueScale(v / Math.max(4, maxNews));
  return divergingColor(v, RANGE[m]);
}

export function legendFor(m: ColorMetric, maxNews: number): { stops: string[]; labels: [string, string, string] } {
  if (m === "rvol") return { stops: [amberScale(0), amberScale(0.5), amberScale(1)], labels: ["Tranquilo", "", "Muy activo"] };
  if (m === "news") return { stops: [blueScale(0), blueScale(0.5), blueScale(1)], labels: ["Poco", "", `${Math.max(4, maxNews)}+ noticias`] };
  const r = RANGE[m];
  return {
    stops: [divergingColor(-r, r), divergingColor(-r / 3, r), divergingColor(0, r), divergingColor(r / 3, r), divergingColor(r, r)],
    labels: [`−${r}%`, "0%", `+${r}%`],
  };
}
