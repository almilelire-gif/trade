// Finnhub (tier gratuito: 60 req/min). Solo se activa si FINNHUB_API_KEY existe.
// Cotización en tiempo real de acciones de EEUU (precio + variación diaria).
import { ASSETS } from "@/lib/assets";
import { fetchWithTimeout } from "@/lib/utils";
import { guarded } from "../cache/circuitBreaker";
import type { QuotePatch } from "./types";

interface FinnhubQuote {
  c: number; // current
  dp: number; // % change
  pc: number; // previous close
}

export function finnhubEnabled() {
  return !!process.env.FINNHUB_API_KEY;
}

export async function fetchFinnhub(): Promise<Record<string, QuotePatch>> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) throw new Error("FINNHUB_API_KEY no configurada");
  const defs = ASSETS.filter((a) => a.finnhub);
  return guarded("finnhub", async () => {
    const out: Record<string, QuotePatch> = {};
    // ~34 símbolos por refresco; con caché de 60s queda bajo el límite de 60 req/min.
    const batches: (typeof defs)[] = [];
    for (let i = 0; i < defs.length; i += 10) batches.push(defs.slice(i, i + 10));
    for (const batch of batches) {
      await Promise.all(
        batch.map(async (def) => {
          try {
            const res = await fetchWithTimeout(
              `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(def.finnhub!)}&token=${key}`,
              { timeoutMs: 4000 },
            );
            if (!res.ok) return;
            const q = (await res.json()) as FinnhubQuote;
            if (!q.c) return;
            out[def.symbol] = { price: q.c, change1d: q.dp, quality: "live", source: "Finnhub" };
          } catch {
            /* símbolo individual fallido: se cubre con otra fuente */
          }
        }),
      );
    }
    if (!Object.keys(out).length) throw new Error("Finnhub: sin datos");
    return out;
  });
}
