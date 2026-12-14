// Orquestador de datos de mercado: combina proveedores reales (con caché,
// circuit breaker y fallback) sobre la base del simulador determinista.
import { ASSETS, ASSET_MAP } from "@/lib/assets";
import type { AssetQuote, DataQuality, MarketSnapshot, ProviderStatus } from "@/lib/types";
import { isDemoMode } from "@/lib/utils";
import { cached } from "../cache/memoryCache";
import { breakerInfo } from "../cache/circuitBreaker";
import { simulateQuote } from "../providers/mockLiveProvider";
import { fetchCoinGecko } from "../providers/coinGeckoProvider";
import { fetchBinance } from "../providers/binanceProvider";
import { fetchYahoo } from "../providers/yahooProvider";
import { fetchFinnhub, finnhubEnabled } from "../providers/finnhubProvider";
import type { QuotePatch } from "../providers/types";

interface ProviderDef {
  id: string;
  label: string;
  ttlMs: number;
  fn: () => Promise<Record<string, QuotePatch>>;
  enabled: () => boolean;
}

// Orden = prioridad ascendente (los últimos sobrescriben a los primeros).
const PROVIDERS: ProviderDef[] = [
  { id: "yahoo", label: "Yahoo Finance", ttlMs: 120_000, fn: fetchYahoo, enabled: () => process.env.DISABLE_YAHOO !== "true" },
  { id: "coingecko", label: "CoinGecko", ttlMs: 60_000, fn: fetchCoinGecko, enabled: () => true },
  { id: "binance", label: "Binance", ttlMs: 20_000, fn: fetchBinance, enabled: () => true },
  { id: "finnhub", label: "Finnhub", ttlMs: 60_000, fn: fetchFinnhub, enabled: finnhubEnabled },
];

const FIRST_LOAD_BUDGET_MS = 3500;

function withBudget<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, rej) => setTimeout(() => rej(new Error("tiempo de espera agotado (sigue cargando en 2º plano)")), ms)),
  ]);
}

interface ProviderOutcome {
  def: ProviderDef;
  patches: Record<string, QuotePatch>;
  stale: boolean;
  ageMs: number;
  error?: string;
}

async function runProviders(): Promise<ProviderOutcome[]> {
  if (isDemoMode()) return [];
  const active = PROVIDERS.filter((p) => p.enabled());
  return Promise.all(
    active.map(async (def): Promise<ProviderOutcome> => {
      try {
        const r = await withBudget(cached(`prov:${def.id}`, def.fn, { ttlMs: def.ttlMs, staleMs: def.ttlMs * 20 }), FIRST_LOAD_BUDGET_MS);
        return { def, patches: r.value, stale: r.stale, ageMs: r.ageMs };
      } catch (err) {
        return { def, patches: {}, stale: false, ageMs: 0, error: err instanceof Error ? err.message : String(err) };
      }
    }),
  );
}

function scale(arr: number[], factor: number) {
  return arr.map((v) => v * factor);
}

export function mergeQuote(sim: AssetQuote, layers: { patch: QuotePatch; staleTooLong: boolean }[]): AssetQuote {
  if (!layers.length) return sim;
  const q: AssetQuote = { ...sim };
  const sources: string[] = [];
  let quality: DataQuality = "simulated";
  let realSpark = false;
  let realHistory = false;
  for (const { patch, staleTooLong } of layers) {
    if (patch.price != null && Number.isFinite(patch.price)) q.price = patch.price;
    if (patch.change1d != null && Number.isFinite(patch.change1d)) q.change1d = patch.change1d;
    if (patch.change1w != null && Number.isFinite(patch.change1w)) q.change1w = patch.change1w;
    if (patch.change1m != null && Number.isFinite(patch.change1m)) q.change1m = patch.change1m;
    if (patch.volume != null && patch.volume > 0) q.volume = patch.volume;
    if (patch.marketCap != null && patch.marketCap > 0) q.marketCap = patch.marketCap;
    if (patch.logo) q.logo = patch.logo;
    if (patch.spark?.length) {
      q.spark = patch.spark;
      realSpark = true;
    }
    if (patch.history?.length) {
      q.history = patch.history;
      realHistory = true;
    }
    sources.push(patch.source);
    quality = staleTooLong ? "cached" : patch.quality;
  }
  // Re-escala las curvas simuladas para que terminen en el precio real.
  if (!realSpark) q.spark = scale(sim.spark, q.price / sim.price);
  if (!realHistory) q.history = scale(sim.history, q.price / sim.price);
  q.spark = [...q.spark.slice(0, -1), q.price];
  q.history = [...q.history.slice(0, -1), q.price];
  const def = ASSET_MAP[q.symbol];
  if (def && !layers.some((l) => l.patch.marketCap)) q.marketCap = def.marketCap * (q.price / def.refPrice);
  q.relVolume = def && def.avgVolume > 0 ? q.volume / def.avgVolume : 0;
  q.quality = quality;
  q.source = Array.from(new Set(sources)).join(" + ");
  q.decimals = def?.decimals ?? (q.price >= 1 ? 2 : 4);
  return q;
}

async function buildSnapshot(): Promise<MarketSnapshot> {
  const now = Date.now();
  const outcomes = await runProviders();
  const quotes = ASSETS.map((def) => {
    const sim = simulateQuote(def, now);
    const layers = outcomes
      .filter((o) => o.patches[def.symbol])
      .map((o) => ({ patch: o.patches[def.symbol], staleTooLong: o.ageMs > o.def.ttlMs * 3 }));
    return mergeQuote(sim, layers);
  });
  const sources: ProviderStatus[] = outcomes.map((o) => ({
    id: o.def.id,
    label: o.def.label,
    ok: !o.error && Object.keys(o.patches).length > 0,
    count: Object.keys(o.patches).length,
    quality: o.stale ? "cached" : (Object.values(o.patches)[0]?.quality ?? "delayed"),
    message: o.error ?? breakerInfo(o.def.id)?.lastError,
  }));
  const simulatedCount = quotes.filter((q) => q.quality === "simulated").length;
  sources.push({
    id: "simulator",
    label: "Simulador realista",
    ok: true,
    count: simulatedCount,
    quality: "simulated",
    message: simulatedCount ? "Rellena activos sin fuente real disponible" : undefined,
  });
  return { quotes, generatedAt: new Date(now).toISOString(), sources };
}

/** Snapshot completo. Cacheado 4s: los proveedores tienen su propia caché más larga. */
export async function getMarketSnapshot(): Promise<MarketSnapshot> {
  const r = await cached("market:snapshot", buildSnapshot, { ttlMs: 4000, staleMs: 0 });
  return r.value;
}

export async function getQuotesMap(): Promise<Record<string, AssetQuote>> {
  const snap = await getMarketSnapshot();
  return Object.fromEntries(snap.quotes.map((q) => [q.symbol, q]));
}

export async function getQuote(symbol: string): Promise<AssetQuote | null> {
  const map = await getQuotesMap();
  return map[symbol.toUpperCase()] ?? null;
}
