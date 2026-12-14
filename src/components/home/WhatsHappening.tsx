"use client";
// Resumen del mercado: tres bloques que cuentan el día en 5 segundos.
import { useMemo } from "react";
import Link from "next/link";
import { useFeed, useMarket, useNewsCounts, useTrades } from "@/hooks/queries";
import { useUser } from "@/components/providers/UserState";
import { useUI } from "@/components/providers/UIState";
import { catalystFor } from "@/components/feed/TopMovers";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { Avatar } from "@/components/ui/Avatar";
import { Change } from "@/components/ui/Price";
import { Skeleton } from "@/components/ui/Skeleton";
import { sourceName } from "@/components/ui/SourceIcon";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { SideBadge } from "@/components/social/TradeFeedCard";
import { formatPrice } from "@/lib/format";

function Card({ title, children, loading }: { title: string; children: React.ReactNode; loading?: boolean }) {
  return (
    <section className="panel flex min-h-[230px] flex-col px-[18px] py-4">
      <h2 className="mb-2.5 text-[13px] font-semibold text-strong">{title}</h2>
      {loading ? (
        <div className="space-y-3 pt-2">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      ) : (
        children
      )}
    </section>
  );
}

export function TickerPillButton({ symbol, onClick }: { symbol: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="num h-[22px] rounded-[3px] bg-hover px-2 text-[11px] text-soft transition-colors hover:text-strong">
      {symbol}
    </button>
  );
}

export function WhatsHappening() {
  const { quotes, map, isLoading } = useMarket();
  const { data: feed, isLoading: feedLoading } = useFeed();
  const mentions = useNewsCounts();
  const { following, hydrated } = useUser();
  const { openAsset } = useUI();
  const { data: followedTrades, isLoading: tradesLoading } = useTrades({ usernames: following.length ? following : undefined, limit: 1 });

  // Los tres movimientos más grandes del día (subidas o bajadas).
  const movers = useMemo(
    () =>
      [...quotes]
        .filter((q) => q.sector !== "macro")
        .sort((a, b) => Math.abs(b.change1d) - Math.abs(a.change1d))
        .slice(0, 3),
    [quotes],
  );

  const keyNews = useMemo(() => {
    const items = feed?.items ?? [];
    const cutoff = Date.now() - 12 * 3_600_000;
    const recent = items.filter((i) => new Date(i.publishedAt).getTime() > cutoff && i.tickers.length);
    return recent.find((i) => i.impact === "high") ?? [...recent].sort((a, b) => b.tickers.reduce((s, t) => s + (mentions[t] ?? 0), 0) - a.tickers.reduce((s, t) => s + (mentions[t] ?? 0), 0))[0];
  }, [feed, mentions]);

  const move = followedTrades?.[0];
  const moveDate = move ? (move.status === "CLOSED" ? move.closedAt! : move.openedAt) : null;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[1.15fr_1fr_1fr]">
      <Card title="Lo que más se mueve hoy" loading={isLoading || !movers.length}>
        <div>
          {movers.map((q) => {
            const why = catalystFor(q.symbol, feed?.items ?? []);
            return (
              <button key={q.symbol} onClick={() => openAsset(q.symbol)} className="flex w-full gap-3 border-t border-line-soft py-2.5 text-left first:border-t-0 first:pt-1">
                <AssetLogo symbol={q.symbol} size={30} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="truncate text-[15px] font-medium text-strong">{q.name}</span>
                    <span className="num shrink-0 text-xs text-dim">{q.symbol}</span>
                    <Change value={q.change1d} className="ml-auto shrink-0 text-[15px] font-medium" />
                  </span>
                  <span className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-muted">
                    {why ? why.title : "Sin una noticia concreta detrás: parece un movimiento del propio mercado."}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card title="Noticia clave" loading={feedLoading}>
        {keyNews ? (
          <>
            <a href={keyNews.url} target="_blank" rel="noopener noreferrer" className="line-clamp-3 text-[19px] font-semibold leading-snug text-strong hover:underline">
              {keyNews.title}
            </a>
            <p className="mt-2 text-[13px] text-dim">
              <span className="text-fg">{sourceName(keyNews)}</span> · <TimeAgo iso={keyNews.publishedAt} />
              {keyNews.quality === "demo" && " · Ejemplo"}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {keyNews.tickers.slice(0, 5).map((t) => (
                <TickerPillButton key={t} symbol={t} onClick={() => openAsset(t)} />
              ))}
            </div>
            {keyNews.summary && keyNews.summary !== keyNews.title && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">{keyNews.summary}</p>}
          </>
        ) : (
          <p className="text-sm text-dim">Todo tranquilo por ahora. Aquí aparecerá la noticia más importante del día.</p>
        )}
      </Card>

      <Card title={following.length ? "Último movimiento de quien sigues" : "Último movimiento de la comunidad"} loading={!hydrated || tradesLoading}>
        {move ? (
          <>
            <Link href={`/trader/${move.username}`} className="group flex items-center gap-3 pt-1">
              <Avatar name={move.username} size={38} />
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-medium text-strong group-hover:underline">{move.trader?.displayName ?? move.username}</span>
                <span className="text-xs text-dim">
                  @{move.username} · {moveDate && <TimeAgo iso={moveDate} />}
                </span>
              </span>
            </Link>
            <button onClick={() => openAsset(move.symbol)} className="mt-4 flex flex-wrap items-center gap-2.5 text-left">
              {move.status === "CLOSED" && <span className="text-[13px] text-muted">Cerró</span>}
              <SideBadge side={move.side} />
              <AssetLogo symbol={move.symbol} size={26} />
              <span className="text-[15px] font-medium text-strong">{map[move.symbol]?.name ?? move.symbol}</span>
              <span className="num text-sm text-fg">a {formatPrice(move.status === "CLOSED" ? move.exitPrice! : move.entryPrice)}</span>
            </button>
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-soft">“{move.thesis}”</p>
          </>
        ) : (
          <p className="text-sm text-dim">Sigue a inversores para ver aquí sus compras y ventas.</p>
        )}
      </Card>
    </div>
  );
}
