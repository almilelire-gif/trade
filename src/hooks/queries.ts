"use client";
import { useMemo, useEffect, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import type { AssetQuote, FeedResponse, MarketSnapshot, TradeView, TraderSummary } from "@/lib/types";
import { ensureLiveStream, getLiveState, getServerLiveState, subscribeLive } from "@/lib/liveTicks";
import { registerRemoteLogo } from "@/lib/logos";
import { useLiveInterval } from "./network";

async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return (await res.json()) as T;
}

export async function postJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Error ${res.status}`);
  return data;
}

export function useLiveState() {
  return useSyncExternalStore(subscribeLive, getLiveState, getServerLiveState);
}

/**
 * Mercado: REST inicial + polling cada 15s, con superposición de ticks en vivo
 * del WebSocket de Binance (Web Worker) para cripto.
 */
export function useMarket() {
  const interval = useLiveInterval(15_000, 60_000);
  const q = useQuery({
    queryKey: ["market"],
    queryFn: () => getJSON<MarketSnapshot>("/api/market"),
    refetchInterval: interval,
  });
  const live = useLiveState();
  useEffect(() => {
    ensureLiveStream();
  }, []);

  const quotes = useMemo<AssetQuote[]>(() => {
    const base = q.data?.quotes ?? [];
    for (const x of base) registerRemoteLogo(x.symbol, x.logo);
    if (!Object.keys(live.ticks).length) return base;
    return base.map((quote) => {
      const t = live.ticks[quote.symbol];
      if (!t || !t.price) return quote;
      const factor = t.price / quote.price;
      return {
        ...quote,
        price: t.price,
        change1d: t.change1d,
        volume: t.volume || quote.volume,
        relVolume: quote.relVolume && quote.volume ? (quote.relVolume * (t.volume || quote.volume)) / quote.volume : quote.relVolume,
        spark: [...quote.spark.slice(0, -1).map((v) => (quote.quality === "simulated" ? v * factor : v)), t.price],
        history: [...quote.history.slice(0, -1).map((v) => (quote.quality === "simulated" ? v * factor : v)), t.price],
        quality: "live" as const,
        source: "Binance WS",
        updatedAt: new Date(t.ts).toISOString(),
      };
    });
  }, [q.data, live.ticks]);

  const map = useMemo(() => Object.fromEntries(quotes.map((x) => [x.symbol, x])) as Record<string, AssetQuote>, [quotes]);
  return { ...q, quotes, map, live };
}

export function useFeed() {
  const interval = useLiveInterval(15_000, 60_000);
  return useQuery({
    queryKey: ["feed"],
    queryFn: () => getJSON<FeedResponse>("/api/feed"),
    refetchInterval: interval,
  });
}

/** Nº de noticias/menciones por ticker en las últimas 24h. */
export function useNewsCounts() {
  const { data } = useFeed();
  return useMemo(() => {
    const counts: Record<string, number> = {};
    const cutoff = Date.now() - 86_400_000;
    for (const it of data?.items ?? []) {
      if (new Date(it.publishedAt).getTime() < cutoff) continue;
      for (const t of it.tickers) counts[t] = (counts[t] ?? 0) + 1;
    }
    return counts;
  }, [data]);
}

export function useLeaderboard() {
  return useQuery({
    queryKey: ["leaderboard"],
    queryFn: () => getJSON<{ traders: TraderSummary[] }>("/api/trades/leaderboard").then((r) => r.traders),
    refetchInterval: 30_000,
  });
}

export function useTrades(params: { username?: string; usernames?: string[]; symbol?: string; limit?: number } = {}) {
  const sp = new URLSearchParams();
  if (params.username) sp.set("username", params.username);
  if (params.usernames?.length) sp.set("usernames", params.usernames.join(","));
  if (params.symbol) sp.set("symbol", params.symbol);
  sp.set("limit", String(params.limit ?? 60));
  return useQuery({
    queryKey: ["trades", sp.toString()],
    queryFn: () => getJSON<{ trades: TradeView[] }>(`/api/trades?${sp}`).then((r) => r.trades),
    refetchInterval: 20_000,
  });
}

export function useTraderProfile(username: string) {
  return useQuery({
    queryKey: ["trader", username],
    queryFn: () => getJSON<{ trader: TraderSummary; trades: TradeView[] }>(`/api/trades/traders/${encodeURIComponent(username)}`),
    refetchInterval: 30_000,
  });
}

export function useAssetDetail(symbol: string | null) {
  return useQuery({
    queryKey: ["asset", symbol],
    queryFn: () => getJSON<{ quote: AssetQuote; holders: TradeView[]; recent: TradeView[] }>(`/api/market/${encodeURIComponent(symbol!)}`),
    enabled: !!symbol,
    refetchInterval: 30_000,
  });
}
