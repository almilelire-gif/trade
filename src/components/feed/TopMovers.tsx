"use client";
// Widget "Por qué se mueven": activos con mayor movimiento anómalo o pico de
// menciones hoy + el titular más reciente que lo explica.
import { useMemo } from "react";
import { Zap } from "lucide-react";
import { useFeed, useMarket, useNewsCounts } from "@/hooks/queries";
import { useUI } from "@/components/providers/UIState";
import { ASSET_MAP } from "@/lib/assets";
import type { AssetQuote, FeedItem } from "@/lib/types";
import { Change } from "@/components/ui/Price";
import { Skeleton } from "@/components/ui/Skeleton";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { SectionHeader } from "@/components/ui/PageHeader";
import { Tag } from "@/components/ui/Tag";
import { assetStatus } from "@/lib/humanize";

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

export function TopMovers({ count = 4 }: { count?: number; stacked?: boolean }) {
  const { quotes, isLoading } = useMarket();
  const { data: feed } = useFeed();
  const mentions = useNewsCounts();
  const { openAsset } = useUI();

  const movers = useMemo(
    () =>
      quotes
        .map((q) => ({ q, score: moverScore(q, mentions[q.symbol] ?? 0) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, count)
        .map(({ q }) => ({ q, why: catalystFor(q.symbol, feed?.items ?? []) })),
    [quotes, mentions, feed, count],
  );

  return (
    <section className="panel">
      <SectionHeader icon={Zap} tone="amber" title="Por qué se mueven" subtitle="Movimientos fuera de lo normal y la noticia que los explica" />
      <div className="space-y-1 px-3 pb-3">
        {isLoading
          ? Array.from({ length: count }).map((_, i) => <Skeleton key={i} className="m-2 h-16 rounded-xl" />)
          : movers.map(({ q, why }) => {
              const status = assetStatus(q, { mentions: mentions[q.symbol], keyNews: why?.impact === "high" });
              return (
                <button key={q.symbol} onClick={() => openAsset(q.symbol)} className="flex w-full gap-3 rounded-xl p-2 text-left transition-colors hover:bg-elevated/50">
                  <AssetLogo symbol={q.symbol} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">{q.name}</span>
                      <Change value={q.change1d} digits={1} className="ml-auto text-sm font-semibold" />
                    </span>
                    <span className="mt-0.5 line-clamp-2 text-xs leading-snug text-muted">{why ? why.title : "Sin noticia concreta: movimiento del propio mercado."}</span>
                    <Tag tone={status.tone} className="mt-1.5">
                      {status.label}
                    </Tag>
                  </span>
                </button>
              );
            })}
      </div>
    </section>
  );
}
