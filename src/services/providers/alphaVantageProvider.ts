// Alpha Vantage (25 req/día en el tier gratuito). Por su límite tan bajo solo se
// usa bajo demanda para la ficha de un activo concreto, con caché de 6h.
import { ASSET_MAP } from "@/lib/assets";
import { fetchWithTimeout } from "@/lib/utils";
import { cached } from "../cache/memoryCache";
import { guarded } from "../cache/circuitBreaker";
import type { QuotePatch } from "./types";

export function alphaVantageEnabled() {
  return !!process.env.ALPHA_VANTAGE_API_KEY;
}

export async function fetchAlphaVantageQuote(symbol: string): Promise<QuotePatch | null> {
  const key = process.env.ALPHA_VANTAGE_API_KEY;
  const def = ASSET_MAP[symbol];
  if (!key || !def || def.assetClass !== "stock") return null;
  const r = await cached(
    `av:${symbol}`,
    () =>
      guarded("alphavantage", async () => {
        const res = await fetchWithTimeout(
          `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(symbol.replace(".", "-"))}&apikey=${key}`,
          { timeoutMs: 5000 },
        );
        const json = (await res.json()) as { "Global Quote"?: Record<string, string> };
        const q = json["Global Quote"];
        if (!q || !q["05. price"]) throw new Error("Alpha Vantage: sin datos / límite alcanzado");
        const patch: QuotePatch = {
          price: Number(q["05. price"]),
          change1d: Number((q["10. change percent"] ?? "0").replace("%", "")),
          quality: "delayed",
          source: "Alpha Vantage",
        };
        return patch;
      }),
    { ttlMs: 6 * 3600_000 },
  ).catch(() => null);
  return r?.value ?? null;
}
