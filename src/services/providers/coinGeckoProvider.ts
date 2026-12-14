// CoinGecko API pública (sin API key). Precio, variación 24h/7d/30d, volumen,
// market cap y sparkline 7d horaria de todas las criptos en UNA sola petición.
import { ASSETS } from "@/lib/assets";
import { fetchWithTimeout } from "@/lib/utils";
import { guarded } from "../cache/circuitBreaker";
import type { QuotePatch } from "./types";

interface CgMarket {
  id: string;
  image?: string;
  current_price: number;
  market_cap: number;
  total_volume: number;
  price_change_percentage_24h_in_currency?: number;
  price_change_percentage_7d_in_currency?: number;
  price_change_percentage_30d_in_currency?: number;
  sparkline_in_7d?: { price: number[] };
}

export async function fetchCoinGecko(): Promise<Record<string, QuotePatch>> {
  const defs = ASSETS.filter((a) => a.coingeckoId);
  const ids = defs.map((a) => a.coingeckoId).join(",");
  const url =
    `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}` +
    `&sparkline=true&price_change_percentage=24h,7d,30d&per_page=100`;
  return guarded("coingecko", async () => {
    const res = await fetchWithTimeout(url, { timeoutMs: 6000 });
    if (!res.ok) throw new Error(`CoinGecko HTTP ${res.status}`);
    const data = (await res.json()) as CgMarket[];
    const out: Record<string, QuotePatch> = {};
    for (const m of data) {
      const def = defs.find((d) => d.coingeckoId === m.id);
      if (!def || !m.current_price) continue;
      const spark7d = m.sparkline_in_7d?.price ?? [];
      out[def.symbol] = {
        price: m.current_price,
        change1d: m.price_change_percentage_24h_in_currency,
        change1w: m.price_change_percentage_7d_in_currency,
        change1m: m.price_change_percentage_30d_in_currency,
        volume: m.total_volume,
        marketCap: m.market_cap,
        spark: spark7d.length > 24 ? [...spark7d.slice(-24), m.current_price] : undefined,
        logo: m.image,
        quality: "delayed",
        source: "CoinGecko",
      };
    }
    if (!Object.keys(out).length) throw new Error("CoinGecko: respuesta vacía");
    return out;
  });
}
