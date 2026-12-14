// Yahoo Finance (endpoints públicos de gráficos, sin API key). Se usa con
// concurrencia limitada, timeout corto y circuit breaker porque es un endpoint
// no oficial que puede limitar peticiones o cambiar sin aviso.
import { ASSETS } from "@/lib/assets";
import { fetchWithTimeout } from "@/lib/utils";
import { guarded, isOpen } from "../cache/circuitBreaker";
import type { QuotePatch } from "./types";

interface ChartResponse {
  chart?: {
    result?: {
      meta: { regularMarketPrice?: number; regularMarketVolume?: number; currency?: string };
      indicators: { quote: { close: (number | null)[]; volume?: (number | null)[] }[] };
    }[];
  };
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return out;
}

export async function fetchYahoo(): Promise<Record<string, QuotePatch>> {
  if (process.env.DISABLE_YAHOO === "true") throw new Error("Yahoo desactivado por configuración");
  const defs = ASSETS.filter((a) => a.yahoo);
  return guarded("yahoo", async () => {
    let failures = 0;
    const results = await mapLimit(defs, 6, async (def) => {
      if (isOpen("yahoo")) return null;
      try {
        const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(def.yahoo!)}?range=1mo&interval=1d`;
        const res = await fetchWithTimeout(url, { timeoutMs: 4500 });
        if (!res.ok) throw new Error(`Yahoo HTTP ${res.status}`);
        const json = (await res.json()) as ChartResponse;
        const r = json.chart?.result?.[0];
        if (!r) throw new Error("sin resultado");
        const closes = (r.indicators.quote[0]?.close ?? []).filter((c): c is number => c != null);
        const price = r.meta.regularMarketPrice ?? closes[closes.length - 1];
        if (!price || closes.length < 3) throw new Error("datos insuficientes");
        const at = (back: number) => closes[Math.max(0, closes.length - 1 - back)];
        const vols = r.indicators.quote[0]?.volume ?? [];
        const lastVol = r.meta.regularMarketVolume ?? vols[vols.length - 1] ?? 0;
        const patch: QuotePatch = {
          price,
          change1d: (price / at(1) - 1) * 100,
          change1w: (price / at(5) - 1) * 100,
          change1m: (price / closes[0] - 1) * 100,
          history: [...closes.slice(0, -1), price],
          volume: def.assetClass === "stock" ? (lastVol ?? 0) * price : undefined,
          quality: "delayed",
          source: "Yahoo Finance",
        };
        return [def.symbol, patch] as const;
      } catch {
        failures++;
        return null;
      }
    });
    const out: Record<string, QuotePatch> = {};
    for (const r of results) if (r) out[r[0]] = r[1];
    if (!Object.keys(out).length) throw new Error(`Yahoo: 0/${defs.length} símbolos (${failures} fallos)`);
    return out;
  });
}
