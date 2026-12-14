"use client";
// "¿Qué está pasando ahora?": tres tarjetas que resumen el mercado en 5 segundos.
import { useMemo } from "react";
import Link from "next/link";
import { Flame, TrendingUp, UserRound } from "lucide-react";
import { useFeed, useMarket, useNewsCounts, useTrades } from "@/hooks/queries";
import { useUser } from "@/components/providers/UserState";
import { useUI } from "@/components/providers/UIState";
import { catalystFor } from "@/components/feed/TopMovers";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { Avatar } from "@/components/ui/Avatar";
import { Change } from "@/components/ui/Price";
import { IconChip, type ChipTone } from "@/components/ui/IconChip";
import { Skeleton } from "@/components/ui/Skeleton";
import { SourceIcon, sourceName } from "@/components/ui/SourceIcon";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { SideBadge } from "@/components/social/TradeFeedCard";
import type { LucideIcon } from "lucide-react";
import { formatPrice } from "@/lib/format";

function Card({ icon, tone, title, children, loading }: { icon: LucideIcon; tone: ChipTone; title: string; children: React.ReactNode; loading?: boolean }) {
  return (
    <section className="panel flex min-h-[210px] flex-col p-5">
      <div className="mb-4 flex items-center gap-2.5">
        <IconChip icon={icon} tone={tone} size={30} />
        <h2 className="text-sm font-medium text-muted">{title}</h2>
      </div>
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-10 w-2/3 rounded-lg" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      ) : (
        children
      )}
    </section>
  );
}

export function WhatsHappening() {
  const { quotes, map, isLoading } = useMarket();
  const { data: feed, isLoading: feedLoading } = useFeed();
  const mentions = useNewsCounts();
  const { following, hydrated } = useUser();
  const { openAsset } = useUI();
  const { data: followedTrades, isLoading: tradesLoading } = useTrades({ usernames: following.length ? following : undefined, limit: 1 });

  const top = useMemo(() => {
    const sorted = [...quotes].filter((q) => q.sector !== "macro").sort((a, b) => b.change1d - a.change1d);
    return { best: sorted[0], next: sorted.slice(1, 4) };
  }, [quotes]);
  const why = top.best ? catalystFor(top.best.symbol, feed?.items ?? []) : undefined;

  const keyNews = useMemo(() => {
    const items = feed?.items ?? [];
    const cutoff = Date.now() - 12 * 3_600_000;
    const recent = items.filter((i) => new Date(i.publishedAt).getTime() > cutoff && i.tickers.length);
    return recent.find((i) => i.impact === "high") ?? [...recent].sort((a, b) => b.tickers.reduce((s, t) => s + (mentions[t] ?? 0), 0) - a.tickers.reduce((s, t) => s + (mentions[t] ?? 0), 0))[0];
  }, [feed, mentions]);

  const move = followedTrades?.[0];
  const moveDate = move ? (move.status === "CLOSED" ? move.closedAt! : move.openedAt) : null;

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
      <Card icon={TrendingUp} tone="emerald" title="Lo que más sube hoy" loading={isLoading || !top.best}>
        {top.best && (
          <>
            <button onClick={() => openAsset(top.best.symbol)} className="flex items-center gap-3 text-left">
              <AssetLogo symbol={top.best.symbol} size={44} />
              <span className="min-w-0">
                <span className="block truncate text-lg font-semibold leading-tight">{top.best.name}</span>
                <span className="num text-xs text-dim">{top.best.symbol}</span>
              </span>
              <Change value={top.best.change1d} digits={1} arrow className="ml-auto text-xl font-semibold" />
            </button>
            <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted">{why ? why.title : "Sin una noticia concreta detrás: parece un movimiento del propio mercado."}</p>
            <div className="mt-auto flex items-center gap-3 pt-4">
              {top.next.map((q) => (
                <button key={q.symbol} onClick={() => openAsset(q.symbol)} className="flex items-center gap-1.5 rounded-full py-0.5 pr-2 text-xs hover:bg-elevated" title={q.name}>
                  <AssetLogo symbol={q.symbol} size={20} />
                  <Change value={q.change1d} digits={1} />
                </button>
              ))}
            </div>
          </>
        )}
      </Card>

      <Card icon={Flame} tone="orange" title="Noticia clave" loading={feedLoading}>
        {keyNews ? (
          <>
            <p className="line-clamp-3 text-base font-semibold leading-snug">{keyNews.title}</p>
            <div className="mt-auto flex items-center gap-2 pt-4 text-xs text-dim">
              <SourceIcon item={keyNews} size={18} />
              <span className="truncate">{sourceName(keyNews)}</span>
              <span aria-hidden>·</span>
              <TimeAgo iso={keyNews.publishedAt} />
              {keyNews.quality === "demo" && <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px]">Ejemplo</span>}
              <span className="ml-auto flex -space-x-1.5">
                {keyNews.tickers.slice(0, 4).map((t) => (
                  <button key={t} onClick={() => openAsset(t)} title={map[t]?.name ?? t} className="rounded-full ring-2 ring-surface">
                    <AssetLogo symbol={t} size={26} />
                  </button>
                ))}
              </span>
            </div>
          </>
        ) : (
          <p className="text-sm text-dim">Todo tranquilo por ahora. Te avisaremos aquí cuando salga algo importante.</p>
        )}
      </Card>

      <Card icon={UserRound} tone="violet" title={following.length ? "Último movimiento de quien sigues" : "Último movimiento de la comunidad"} loading={!hydrated || tradesLoading}>
        {move ? (
          <>
            <Link href={`/trader/${move.username}`} className="flex items-center gap-3">
              <Avatar name={move.username} color={move.trader?.avatarColor ?? "#3B82F6"} size={40} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold hover:underline">{move.trader?.displayName ?? move.username}</span>
                <span className="text-xs text-dim">{moveDate && <TimeAgo iso={moveDate} />}</span>
              </span>
            </Link>
            <button onClick={() => openAsset(move.symbol)} className="mt-4 flex items-center gap-3 text-left">
              <AssetLogo symbol={move.symbol} size={36} />
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-sm font-medium">
                  {move.status === "CLOSED" ? "Cerró" : "Abrió"} <SideBadge side={move.side} /> {map[move.symbol]?.name ?? move.symbol}
                </span>
                <span className="text-xs text-dim">
                  a <span className="num">{formatPrice(move.status === "CLOSED" ? move.exitPrice! : move.entryPrice)}</span>
                </span>
              </span>
            </button>
            <p className="mt-3 line-clamp-2 text-sm text-muted">“{move.thesis}”</p>
          </>
        ) : (
          <p className="text-sm text-dim">Sigue a inversores para ver aquí sus compras y ventas.</p>
        )}
      </Card>
    </div>
  );
}
