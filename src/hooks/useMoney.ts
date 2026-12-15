"use client";
// Moneda de referencia (Ajustes → Mercado): convierte precios cotizados en USD a EUR
// con el EUR/USD en vivo. Índices, divisas y tipos no se convierten.
import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import type { MarketSnapshot } from "@/lib/types";
import { ASSET_MAP } from "@/lib/assets";
import { formatPrice } from "@/lib/format";
import { useSession } from "@/components/providers/Session";

const CONVERTIBLE = new Set(["stock", "etf", "crypto", "commodity"]);

export function isUsdPriced(symbol?: string) {
  if (!symbol) return false;
  const def = ASSET_MAP[symbol];
  return !!def && CONVERTIBLE.has(def.assetClass);
}

export function useMoney() {
  const { settings } = useSession();
  const eur = settings.currency === "EUR";
  const { data: rate } = useQuery({
    queryKey: ["market"],
    queryFn: async () => (await (await fetch("/api/market")).json()) as MarketSnapshot,
    select: (d) => d.quotes.find((q) => q.symbol === "EURUSD")?.price,
    enabled: eur,
    staleTime: 15_000,
  });
  const convert = eur && !!rate;
  const fmt = useCallback(
    (value: number | null | undefined, symbol?: string, decimals?: number) => {
      if (value == null || !Number.isFinite(value)) return "—";
      if (!isUsdPriced(symbol)) return formatPrice(value, decimals);
      return convert ? `${formatPrice(value / rate!, decimals)} €` : `$${formatPrice(value, decimals)}`;
    },
    [convert, rate],
  );
  return { currency: settings.currency, fmt, convert, rate: rate ?? null };
}
