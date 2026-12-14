"use client";
// Widget "Top Movers & Why": activos con mayor movimiento anómalo o pico de
// menciones hoy + el titular más reciente que lo explica.
import { useMemo } from "react";
import { Zap } from "lucide-react";
import { useFeed, useMarket, useNewsCounts } from "@/hooks/queries";
import { useUI } from "@/components/providers/UIState";
import { ASSET_MAP, matchesFilter } from "@/lib/assets";
import type { AssetQuote, FeedItem } from "@/lib/types";
import { FlashPrice, Change } from "@/components/ui/Price";
import { Sparkline } from "@/components/ui/Sparkline";
import { Skeleton } from "@/components/ui/Skeleton";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { formatMultiple } from "@/lib/format";

export function moverScore(q: AssetQuote, mentions: number) {
  const def = ASSET_MAP[q.symbol];
  const dailyVol = ((def?.vol ?? 0.3) / Math.sqrt(300)) * 100;
  return Math.abs(q.change1d) / dailyVol + Math.min(3, mentions / 3) * 0.6 + Math.max(0, (q.relVolume || 1) - 1) * 0.5;
}

export function catalystFor(symbol: string, items: FeedItem[]): FeedItem | undefined {
  const cutoff = Date.now() - 86_400_000;
  const related = items.filter((i) => i.tickers.includes(symbol) && new Date(i.publishedAt).getTime() > cutoff);
  return related.find((i) => i.impact === "high") ?? related.find((i) => i.sentiment !== "neutral") ?? related[0];
}

export function TopMovers({ count = 4, stacked = false }: { count?: number; stacked?: boolean }) {
  const { quotes, isLoading } = useMarket();
  const { data: feed } = useFeed();
  const mentions = useNewsCounts();
  const { openAsset, marketFilter } = useUI();

  const movers = useMemo(
    () =>
      quotes
        .filter((q) => matchesFilter(q, marketFilter))
        .map((q) => ({ q, score: moverScore(q, mentions[q.symbol] ?? 0) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, count)
        .map(({ q }) => ({ q, why: catalystFor(q.symbol, feed?.items ?? []) })),
    [quotes, mentions, feed, count, marketFilter],
  );

  return (
    <section className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <Zap className="h-3.5 w-3.5 text-warn" /> Top Movers &amp; Why
        </div>
        {!stacked && <span className="hidden text-[11px] text-dim sm:inline">Movimiento anómalo vs. su volatilidad + pico de menciones</span>}
      </div>
      <div className={stacked ? "grid grid-cols-1 divide-y divide-line" : "grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x"}>
        {isLoading
          ? Array.from({ length: count }).map((_, i) => (
              <div key={i} className="space-y-2 p-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-3 w-full" />
              </div>
            ))
          : movers.map(({ q, why }) => (
              <button key={q.symbol} onClick={() => openAsset(q.symbol)} className="group flex min-w-0 flex-col gap-1.5 p-3 text-left transition-colors hover:bg-elevated/50">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="num text-sm font-semibold">{q.symbol}</span>
                    <span className="ml-2 truncate text-xs text-dim">{q.name}</span>
                  </div>
                  <Sparkline data={q.spark} width={64} height={20} />
                </div>
                <div className="flex items-baseline gap-2">
                  <FlashPrice value={q.price} decimals={q.decimals} className="text-base font-semibold" />
                  <Change value={q.change1d} arrow className="text-sm" />
                  {q.relVolume > 0 && <span className="num ml-auto text-[11px] text-dim">vol {formatMultiple(q.relVolume)}</span>}
                </div>
                <p className="line-clamp-2 text-xs leading-snug text-muted group-hover:text-fg">
                  {why ? (
                    <>
                      <span className="font-medium text-warn">Por qué: </span>
                      {why.title} <TimeAgo iso={why.publishedAt} className="text-[10px] text-dim" />
                    </>
                  ) : (
                    <span className="text-dim">Sin catalizador claro en noticias: posible movimiento técnico o de flujos.</span>
                  )}
                </p>
              </button>
            ))}
      </div>
    </section>
  );
}
