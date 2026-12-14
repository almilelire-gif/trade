// Lenguaje humano: traduce métricas técnicas a etiquetas que cualquiera entiende.
import { ASSET_MAP } from "./assets";
import type { AssetQuote, DataQuality, FeedItem, TradeHorizon, TraderStyle } from "./types";

export type Tone = "bull" | "bear" | "warn" | "brand" | "neutral";

/** Cuántas "desviaciones normales" se ha movido hoy (1 = un día típico). */
export function moveStrength(q: Pick<AssetQuote, "symbol" | "change1d">) {
  const vol = ASSET_MAP[q.symbol]?.vol ?? 0.3;
  const dailyPct = (vol / Math.sqrt(252)) * 100;
  return q.change1d / dailyPct;
}

/** UNA etiqueta de estado clara por activo ("por qué importa"). */
export function assetStatus(
  q: Pick<AssetQuote, "symbol" | "change1d">,
  ctx: { mentions?: number; keyNews?: boolean } = {},
): { label: string; tone: Tone } {
  const z = moveStrength(q);
  if (z >= 1.5) return { label: "Subiendo fuerte", tone: "bull" };
  if (z <= -1.5) return { label: "Cayendo fuerte", tone: "bear" };
  if (ctx.keyNews) return { label: "Noticia clave", tone: "warn" };
  if ((ctx.mentions ?? 0) >= 5) return { label: "Muy comentado", tone: "brand" };
  if (z >= 0.5) return { label: "Al alza", tone: "bull" };
  if (z <= -0.5) return { label: "A la baja", tone: "bear" };
  return { label: "Estable", tone: "neutral" };
}

export const QUALITY_HUMAN: Record<DataQuality | "demo", { label: string; hint: string }> = {
  live: { label: "En vivo", hint: "Precio en tiempo real" },
  delayed: { label: "Con retraso", hint: "Dato real con unos minutos de retraso" },
  cached: { label: "Último dato", hint: "Último dato real conocido; la fuente no responde ahora" },
  simulated: { label: "Simulado", hint: "Sin fuente real disponible ahora mismo: valor simulado de forma realista" },
  demo: { label: "Ejemplo", hint: "Contenido de ejemplo generado automáticamente" },
};

/** Una única insignia por noticia: Clave / Positivo / Negativo / Neutral. */
export function newsBadge(item: Pick<FeedItem, "impact" | "sentiment">): { label: string; tone: Tone } {
  if (item.impact === "high") return { label: "Clave", tone: "warn" };
  if (item.sentiment === "bullish") return { label: "Positivo", tone: "bull" };
  if (item.sentiment === "bearish") return { label: "Negativo", tone: "bear" };
  return { label: "Neutral", tone: "neutral" };
}

export const HORIZON_HUMAN: Record<TradeHorizon, { label: string; hint: string }> = {
  INTRADAY: { label: "Corto plazo", hint: "Intradía (horas)" },
  SWING: { label: "Medio plazo", hint: "Swing (días/semanas)" },
  LONG_TERM: { label: "Largo plazo", hint: "Meses o años" },
};

export const STYLE_HUMAN: Record<TraderStyle, { label: string; tone: "blue" | "violet" | "emerald" | "amber" }> = {
  DAY_TRADER: { label: "Intradía", tone: "amber" },
  SWING: { label: "Swing", tone: "violet" },
  VALUE: { label: "Largo plazo", tone: "emerald" },
  CRYPTO: { label: "Cripto", tone: "blue" },
};

export const TONE_TEXT: Record<Tone, string> = {
  bull: "text-bull",
  bear: "text-bear",
  warn: "text-warn",
  brand: "text-[#60a5fa]",
  neutral: "text-muted",
};
