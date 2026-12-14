"use client";
// Panel lateral de detalle del activo. Se actualiza al hacer clic en cualquier
// celda del mapa, pill de ticker o resultado de búsqueda (cross-filtering).
import { useMemo, useState } from "react";
import Link from "next/link";
import { Bell, Copy, Flame, Plus, Star, X, Users, Newspaper, Sparkles } from "lucide-react";
import { useUI } from "@/components/providers/UIState";
import { useUser } from "@/components/providers/UserState";
import { useToast } from "@/components/providers/Toaster";
import { useAssetDetail, useFeed, useMarket } from "@/hooks/queries";
import { ASSET_MAP, SECTORS } from "@/lib/assets";
import type { AssetQuote, FeedItem } from "@/lib/types";
import { formatCompact, formatMultiple, formatPct, formatPrice } from "@/lib/format";
import { FlashPrice, Change } from "@/components/ui/Price";
import { QualityBadge } from "@/components/ui/Badge";
import { PriceChart } from "@/components/ui/PriceChart";
import { Segmented } from "@/components/ui/Segmented";
import { Avatar } from "@/components/ui/Avatar";
import { Skeleton } from "@/components/ui/Skeleton";
import { FeedCard } from "@/components/feed/FeedCard";
import { SideBadge } from "@/components/social/TradeFeedCard";
import { cn } from "@/lib/utils";

function whyItMoves(q: AssetQuote, items: FeedItem[]): { text: string; catalyst?: FeedItem } {
  const dir = q.change1d > 0.05 ? "sube" : q.change1d < -0.05 ? "cae" : "se mantiene plano";
  const def = ASSET_MAP[q.symbol];
  const dailyVol = ((def?.vol ?? 0.3) / Math.sqrt(300)) * 100;
  const z = Math.abs(q.change1d) / dailyVol;
  const intensity = z > 2 ? "un movimiento inusualmente fuerte" : z > 1 ? "un movimiento por encima de lo normal" : "un movimiento dentro de su rango habitual";
  const bull = items.filter((i) => i.sentiment === "bullish").length;
  const bear = items.filter((i) => i.sentiment === "bearish").length;
  const tone = !items.length ? "sin cobertura relevante en noticias" : bull > bear ? "con sesgo mayoritariamente alcista en noticias y redes" : bear > bull ? "con sesgo mayoritariamente bajista en noticias y redes" : "con sentimiento mixto";
  const vol = q.relVolume ? ` y un volumen ${formatMultiple(q.relVolume)} su media` : "";
  const catalyst = items.find((i) => i.impact === "high") ?? items.find((i) => i.sentiment !== "neutral") ?? items[0];
  const text = `${q.symbol} ${dir} ${formatPct(q.change1d)} hoy: ${intensity}${vol}. ${items.length} noticias/menciones en 24h, ${tone}.`;
  return { text, catalyst };
}

export function AssetDrawer() {
  const { drawerSymbol, closeAsset, openNewTrade } = useUI();
  const { map } = useMarket();
  const { data: feed } = useFeed();
  const detail = useAssetDetail(drawerSymbol);
  const { isWatched, toggleWatch, addAlert, openPaper } = useUser();
  const { toast } = useToast();
  const [range, setRange] = useState<"24h" | "1m">("24h");

  const q = drawerSymbol ? (map[drawerSymbol] ?? detail.data?.quote) : undefined;
  const news = useMemo(() => {
    if (!drawerSymbol) return [];
    const cutoff = Date.now() - 86_400_000;
    return (feed?.items ?? []).filter((i) => i.tickers.includes(drawerSymbol) && new Date(i.publishedAt).getTime() > cutoff);
  }, [feed, drawerSymbol]);

  if (!drawerSymbol) return null;
  const def = ASSET_MAP[drawerSymbol];
  const why = q ? whyItMoves(q, news) : null;
  const watched = isWatched(drawerSymbol);

  const quickAlert = (kind: "UP_PCT" | "DOWN_PCT" | "HIGH_IMPACT_NEWS") => {
    addAlert({ symbol: drawerSymbol, kind, threshold: kind === "HIGH_IMPACT_NEWS" ? 0 : 3 });
    toast({ tone: "success", title: "Alerta creada", body: kind === "HIGH_IMPACT_NEWS" ? `Noticia de alto impacto en ${drawerSymbol}` : `${drawerSymbol} ${kind === "UP_PCT" ? "sube" : "baja"} más de 3% en el día` });
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={closeAsset} />
      <aside
        key={drawerSymbol}
        className="fixed bottom-0 right-0 top-12 z-50 flex w-full animate-slide-in-right flex-col border-l border-line bg-surface shadow-2xl shadow-black/60 sm:w-[440px]"
        aria-label={`Detalle de ${drawerSymbol}`}
      >
        <header className="flex items-start gap-3 border-b border-line p-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="num text-lg font-semibold">{drawerSymbol}</h2>
              {q && <QualityBadge quality={q.quality} source={q.source} />}
            </div>
            <p className="truncate text-xs text-muted">
              {def?.name} · {def ? SECTORS[def.sector].label : ""} {q ? `· ${q.source}` : ""}
            </p>
          </div>
          <button onClick={() => toggleWatch(drawerSymbol)} className={cn("btn h-8 w-8 px-0", watched && "border-warn/40 text-warn")} aria-pressed={watched} title={watched ? "Quitar de watchlist" : "Añadir a watchlist"}>
            <Star className={cn("h-4 w-4", watched && "fill-warn")} />
          </button>
          <button onClick={closeAsset} className="btn btn-ghost h-8 w-8 px-0" aria-label="Cerrar panel">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {!q ? (
            <div className="space-y-3 p-4">
              <Skeleton className="h-8 w-40" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : (
            <>
              <div className="space-y-3 p-4">
                <div className="flex items-end justify-between gap-3">
                  <FlashPrice value={q.price} decimals={q.decimals} className="text-3xl font-semibold tracking-tight" />
                  <Segmented
                    size="xs"
                    value={range}
                    onChange={setRange}
                    options={[
                      { value: "24h", label: "24H" },
                      { value: "1m", label: "1M" },
                    ]}
                  />
                </div>
                <div className="flex gap-4 text-xs">
                  {(
                    [
                      ["1D", q.change1d],
                      ["1W", q.change1w],
                      ["1M", q.change1m],
                    ] as const
                  ).map(([l, v]) => (
                    <span key={l} className="flex items-center gap-1.5">
                      <span className="text-dim">{l}</span>
                      <Change value={v} arrow className="font-medium" />
                    </span>
                  ))}
                </div>
                <PriceChart
                  data={range === "24h" ? q.spark : q.history}
                  decimals={q.decimals}
                  label={(i, n) => (range === "24h" ? `hace ${Math.round(((n - 1 - i) / (n - 1)) * 24)}h` : `hace ${n - 1 - i}d`)}
                />
                <div className="grid grid-cols-3 gap-px overflow-hidden rounded-md border border-line bg-line text-xs">
                  {[
                    ["Volumen 24h", q.volume ? formatCompact(q.volume) : "—"],
                    ["Vol. relativo", q.relVolume ? formatMultiple(q.relVolume) : "—"],
                    ["Capitalización", q.sector === "macro" ? "—" : formatCompact(q.marketCap)],
                    ["Noticias 24h", String(news.length)],
                    ["Holders", String(detail.data?.holders.length ?? "…")],
                    ["Actualizado", new Date(q.updatedAt).toLocaleTimeString("es-ES")],
                  ].map(([l, v]) => (
                    <div key={l} className="bg-surface p-2">
                      <p className="text-[10px] text-dim">{l}</p>
                      <p className="num mt-0.5 text-fg">{v}</p>
                    </div>
                  ))}
                </div>
              </div>

              {why && (
                <section className="mx-4 rounded-md border border-warn/20 bg-warn/[0.05] p-3">
                  <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-warn">
                    <Sparkles className="h-3.5 w-3.5" /> Por qué se mueve hoy
                  </p>
                  <p className="text-[13px] leading-relaxed text-fg">{why.text}</p>
                  {why.catalyst && (
                    <p className="mt-2 text-xs text-muted">
                      <span className="inline-flex items-center gap-1 font-medium text-fg">
                        {why.catalyst.impact === "high" && <Flame className="h-3 w-3 text-warn" />}Catalizador principal:
                      </span>{" "}
                      {why.catalyst.title} <span className="text-dim">({why.catalyst.source})</span>
                    </p>
                  )}
                </section>
              )}

              <div className="grid grid-cols-2 gap-2 p-4">
                <button className="btn" onClick={() => openNewTrade({ symbol: drawerSymbol })}>
                  <Plus className="h-3.5 w-3.5" /> Publicar trade
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    openPaper({ symbol: drawerSymbol, side: "BUY", entryPrice: q.price, notional: 1000 });
                    toast({ tone: "success", title: `Compra simulada de ${drawerSymbol}`, body: `1.000 $ virtuales a ${formatPrice(q.price, q.decimals)}` });
                  }}
                >
                  <Copy className="h-3.5 w-3.5" /> Simular compra
                </button>
                <div className="col-span-2 flex flex-wrap items-center gap-1.5">
                  <Bell className="h-3.5 w-3.5 text-dim" />
                  <span className="text-[11px] text-dim">Alerta rápida:</span>
                  <button className="chip h-6" onClick={() => quickAlert("UP_PCT")}>
                    +3% día
                  </button>
                  <button className="chip h-6" onClick={() => quickAlert("DOWN_PCT")}>
                    −3% día
                  </button>
                  <button className="chip h-6" onClick={() => quickAlert("HIGH_IMPACT_NEWS")}>
                    Noticia alto impacto
                  </button>
                </div>
              </div>

              <section className="border-t border-line">
                <p className="panel-title px-4 pt-3">
                  <Users className="h-3.5 w-3.5" /> Inversores con posición abierta
                </p>
                <div className="p-2">
                  {detail.isLoading ? (
                    <Skeleton className="m-2 h-10" />
                  ) : detail.data?.holders.length ? (
                    detail.data.holders.slice(0, 8).map((t) => {
                      const pnl = t.side === "BUY" ? (q.price / t.entryPrice - 1) * 100 : (1 - q.price / t.entryPrice) * 100;
                      return (
                        <Link key={t.id} href={`/trader/${t.username}#${t.id}`} className="flex items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-elevated">
                          <Avatar name={t.trader?.displayName ?? t.username} color={t.trader?.avatarColor ?? "#3B82F6"} size={24} />
                          <span className="min-w-0 flex-1 truncate text-xs">
                            <span className="text-fg">{t.trader?.displayName ?? t.username}</span> <span className="text-dim">@{t.username}</span>
                          </span>
                          <SideBadge side={t.side} />
                          <span className="num w-20 text-right text-[11px] text-muted">{formatPrice(t.entryPrice)}</span>
                          <Change value={pnl} className="w-16 text-right text-[11px]" />
                        </Link>
                      );
                    })
                  ) : (
                    <p className="px-2 py-3 text-xs text-dim">Nadie de la plataforma tiene posición abierta en {drawerSymbol}.</p>
                  )}
                  {!!detail.data?.recent.length && (
                    <p className="px-2 pt-2 text-[11px] text-dim">
                      Últimas operaciones:{" "}
                      {detail.data.recent.slice(0, 4).map((t, i) => (
                        <span key={t.id}>
                          {i > 0 && " · "}
                          <Link href={`/trader/${t.username}#${t.id}`} className="text-muted hover:underline">
                            @{t.username} {t.side === "BUY" ? "compró" : "vendió"}
                          </Link>
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              </section>

              <section className="border-t border-line">
                <p className="panel-title px-4 pt-3">
                  <Newspaper className="h-3.5 w-3.5" /> Noticias de {drawerSymbol} (24h)
                </p>
                <div className="pt-1">
                  {news.length ? (
                    news.slice(0, 10).map((it) => <FeedCard key={it.id} item={it} quotes={map} dense />)
                  ) : (
                    <p className="px-4 py-4 text-xs text-dim">Sin noticias de {drawerSymbol} en las últimas 24h.</p>
                  )}
                </div>
              </section>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
