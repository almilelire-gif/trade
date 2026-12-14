// Motor Simulador Realista de Tickers en Vivo.
//
// Es DETERMINISTA en función del tiempo: todas las instancias serverless y todos
// los clientes ven exactamente el mismo precio en el mismo instante, sin estado.
//  · Nivel diario: proceso AR(1) con reversión a la media alrededor del precio de referencia.
//  · Intradía: puente browniano suave entre el cierre de ayer y el de hoy + ruido de tick (5s).
// Cuando existe un precio real, el resto de la app re-escala estas curvas para que
// terminen en el precio real (se conservan las formas, se etiqueta la procedencia).

import type { AssetDef, AssetQuote } from "@/lib/types";
import { gaussian, seeded } from "@/lib/random";

const DAY = 86_400_000;
const WINDOW = 160;
const PHI = 0.965;

function sigmaDaily(def: AssetDef) {
  return def.vol / Math.sqrt(def.assetClass === "crypto" ? 365 : 300);
}

const g = globalThis as unknown as { __pulseLevels?: Map<string, number> };
const levelCache: Map<string, number> = (g.__pulseLevels ??= new Map());

function shock(symbol: string, day: number) {
  return gaussian(seeded(`${symbol}:d:${day}`));
}

/** Log-precio de cierre del día `day` (días desde epoch). */
export function logLevel(def: AssetDef, day: number): number {
  const key = `${def.symbol}:${day}`;
  const hit = levelCache.get(key);
  if (hit !== undefined) return hit;
  const s = sigmaDaily(def);
  let x = 0;
  for (let d = day - WINDOW; d <= day; d++) x = PHI * x + s * shock(def.symbol, d);
  const v = Math.log(def.refPrice) + x;
  if (levelCache.size > 50_000) levelCache.clear();
  levelCache.set(key, v);
  return v;
}

/** Precio simulado en el instante t (ms). */
export function simPriceAt(def: AssetDef, t: number): number {
  const day = Math.floor(t / DAY);
  const f = t / DAY - day;
  const l0 = logLevel(def, day - 1);
  const l1 = logLevel(def, day);
  const s = sigmaDaily(def);
  const r = seeded(`${def.symbol}:bridge:${day}`);
  let wiggle = 0;
  for (let k = 1; k <= 4; k++) {
    const phase = r() * Math.PI * 2;
    const freq = k * (0.7 + r() * 1.6);
    wiggle += Math.sin(2 * Math.PI * freq * f + phase) / k;
  }
  const bridge = 0.55 * s * Math.sin(Math.PI * f) * wiggle;
  const bucket = Math.floor(t / 5000);
  const micro = 0.025 * s * gaussian(seeded(`${def.symbol}:t:${bucket}`));
  return Math.exp(l0 + (l1 - l0) * f + bridge + micro);
}

export function simSpark(def: AssetDef, now: number, points = 24, spanMs = DAY): number[] {
  const out: number[] = [];
  for (let i = points - 1; i >= 0; i--) out.push(simPriceAt(def, now - (i * spanMs) / (points - 1)));
  return out;
}

export function simHistory(def: AssetDef, now: number, days = 30): number[] {
  const today = Math.floor(now / DAY);
  const out: number[] = [];
  for (let d = today - days; d < today; d++) out.push(Math.exp(logLevel(def, d)));
  out.push(simPriceAt(def, now));
  return out;
}

export function simulateQuote(def: AssetDef, now = Date.now()): AssetQuote {
  const price = simPriceAt(def, now);
  const p1d = simPriceAt(def, now - DAY);
  const p1w = simPriceAt(def, now - 7 * DAY);
  const p1m = simPriceAt(def, now - 30 * DAY);
  const change1d = (price / p1d - 1) * 100;
  const z = Math.abs(change1d / 100 / sigmaDaily(def));
  const hourBucket = Math.floor(now / 3_600_000);
  const noise = gaussian(seeded(`${def.symbol}:rv:${hourBucket}`));
  const relVolume = Math.min(4.5, Math.max(0.35, 0.75 + 0.32 * z + 0.18 * noise));
  return {
    symbol: def.symbol,
    name: def.name,
    sector: def.sector,
    assetClass: def.assetClass,
    price,
    change1d,
    change1w: (price / p1w - 1) * 100,
    change1m: (price / p1m - 1) * 100,
    volume: def.avgVolume * relVolume,
    marketCap: def.marketCap * (price / def.refPrice),
    relVolume: def.avgVolume > 0 ? relVolume : 0,
    spark: simSpark(def, now),
    history: simHistory(def, now),
    quality: "simulated",
    source: "Simulador",
    updatedAt: new Date(now).toISOString(),
    decimals: def.decimals ?? (price >= 1 ? 2 : 4),
  };
}
