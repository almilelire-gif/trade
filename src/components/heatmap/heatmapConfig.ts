import type { AssetQuote } from "@/lib/types";
import { amberScale, blueScale, divergingColor } from "@/lib/colors";
import { formatMultiple, formatPct } from "@/lib/format";

export type ColorMetric = "1d" | "1w" | "1m" | "rvol" | "news";
export type SizeMetric = "mcap" | "volume";
export type SizeScale = "balanced" | "linear";

export const COLOR_OPTIONS: { value: ColorMetric; label: string; title: string }[] = [
  { value: "1d", label: "1D", title: "Variación hoy (24h)" },
  { value: "1w", label: "1W", title: "Variación 7 días" },
  { value: "1m", label: "1M", title: "Variación 30 días" },
  { value: "rvol", label: "Vol. Rel.", title: "Volumen relativo vs. su media" },
  { value: "news", label: "Menciones", title: "Intensidad de noticias/menciones 24h" },
];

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
  if (m === "news") return `${v} not.`;
  return formatPct(v, 2);
}

export function colorFor(q: AssetQuote, m: ColorMetric, news: Record<string, number>, maxNews: number): string {
  const v = metricValue(q, m, news);
  if (m === "rvol") return q.relVolume ? amberScale((v - 0.6) / 2) : "#1b1e2a";
  if (m === "news") return blueScale(v / Math.max(4, maxNews));
  return divergingColor(v, RANGE[m]);
}

export function legendFor(m: ColorMetric, maxNews: number): { stops: string[]; labels: [string, string, string] } {
  if (m === "rvol") return { stops: [amberScale(0), amberScale(0.5), amberScale(1)], labels: ["≤0.6x", "1.6x", "≥2.6x"] };
  if (m === "news") return { stops: [blueScale(0), blueScale(0.5), blueScale(1)], labels: ["0", String(Math.round(Math.max(4, maxNews) / 2)), `${Math.max(4, maxNews)}+`] };
  const r = RANGE[m];
  return {
    stops: [divergingColor(-r, r), divergingColor(-r / 3, r), divergingColor(0, r), divergingColor(r / 3, r), divergingColor(r, r)],
    labels: [`−${r}%`, "0%", `+${r}%`],
  };
}
