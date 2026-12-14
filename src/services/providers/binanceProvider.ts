// Binance Public REST (endpoint de solo datos de mercado, sin API key y sin
// bloqueo geográfico): data-api.binance.vision. Respaldo de CoinGecko.
import { ASSETS } from "@/lib/assets";
import { fetchWithTimeout } from "@/lib/utils";
import { guarded } from "../cache/circuitBreaker";
import type { QuotePatch } from "./types";

interface Ticker24 {
  symbol: string;
  lastPrice: string;
  priceChangePercent: string;
  quoteVolume: string;
}

const HOSTS = ["https://data-api.binance.vision", "https://api.binance.com"];

export async function fetchBinance(): Promise<Record<string, QuotePatch>> {
  const defs = ASSETS.filter((a) => a.binance);
  const symbols = encodeURIComponent(JSON.stringify(defs.map((d) => d.binance)));
  return guarded("binance", async () => {
    let lastErr: unknown;
    for (const host of HOSTS) {
      try {
        const res = await fetchWithTimeout(`${host}/api/v3/ticker/24hr?symbols=${symbols}`, { timeoutMs: 5000 });
        if (!res.ok) throw new Error(`Binance HTTP ${res.status}`);
        const data = (await res.json()) as Ticker24[];
        const out: Record<string, QuotePatch> = {};
        for (const t of data) {
          const def = defs.find((d) => d.binance === t.symbol);
          if (!def) continue;
          out[def.symbol] = {
            price: Number(t.lastPrice),
            change1d: Number(t.priceChangePercent),
            volume: Number(t.quoteVolume),
            quality: "live",
            source: "Binance",
          };
        }
        return out;
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error("Binance no disponible");
  });
}
