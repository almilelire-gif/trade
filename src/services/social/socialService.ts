import type { TradeView, TraderSummary } from "@/lib/types";
import { cached, invalidate } from "../cache/memoryCache";
import { getQuotesMap } from "../market/marketService";
import { getStore } from "../store";
import type { TradeFilter } from "../store/types";
import { computeStats, toTradeView } from "./stats";

export async function listTradeViews(filter: TradeFilter = {}): Promise<TradeView[]> {
  const [store, quotes] = await Promise.all([getStore(), getQuotesMap()]);
  const [trades, traders] = await Promise.all([store.listTrades(filter), store.listTraders()]);
  const byName = new Map(traders.map((t) => [t.username, t]));
  return trades.map((t) => toTradeView(t, quotes, byName.get(t.username)));
}

async function buildLeaderboard(): Promise<TraderSummary[]> {
  const [store, quotes] = await Promise.all([getStore(), getQuotesMap()]);
  const [traders, trades] = await Promise.all([store.listTraders(), store.listTrades({ limit: 5000 })]);
  return traders
    .map((t) => ({ ...t, stats: computeStats(trades.filter((x) => x.username === t.username), quotes) }))
    .filter((t) => t.stats.totalTrades > 0)
    .sort((a, b) => b.stats.totalReturn - a.stats.totalReturn);
}

export async function getLeaderboard(): Promise<TraderSummary[]> {
  return (await cached("social:leaderboard", buildLeaderboard, { ttlMs: 10_000, staleMs: 60_000 })).value;
}

export async function getTraderProfile(username: string) {
  const [store, quotes] = await Promise.all([getStore(), getQuotesMap()]);
  const trader = await store.getTrader(username);
  if (!trader) return null;
  const trades = await store.listTrades({ username });
  return {
    trader: { ...trader, stats: computeStats(trades, quotes) } satisfies TraderSummary,
    trades: trades.map((t) => toTradeView(t, quotes, trader)),
  };
}

export function invalidateSocial() {
  invalidate("social:");
}
