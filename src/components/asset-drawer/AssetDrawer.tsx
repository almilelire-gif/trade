"use client";
// Panel lateral de detalle del activo. Se actualiza al hacer clic en cualquier
// celda del mapa, pill de ticker o resultado de búsqueda (cross-filtering).
import { useMemo, useState } from "react";
import Link from "next/link";
import { Bell, ChevronDown, Heart, LineChart, Plus, Send, Wallet, X } from "lucide-react";
import { useSession } from "@/components/providers/Session";
import { PostList } from "@/components/network/SocialFeed";
import { useUI } from "@/components/providers/UIState";
import { useUser } from "@/components/providers/UserState";
import { useToast } from "@/components/providers/Toaster";
import { useAssetDetail, useFeed, useMarket } from "@/hooks/queries";
import { ASSET_MAP, SECTORS } from "@/lib/assets";
import type { AssetQuote, FeedItem } from "@/lib/types";
import { formatCompact, formatMultiple, formatPct, formatPrice } from "@/lib/format";
import { FlashPrice, Change } from "@/components/ui/Price";
import { PriceChart } from "@/components/ui/PriceChart";
import { Segmented } from "@/components/ui/Segmented";
import { Avatar } from "@/components/ui/Avatar";
import { Skeleton } from "@/components/ui/Skeleton";
import { FeedCard } from "@/components/feed/FeedCard";
import { SideBadge } from "@/components/social/TradeFeedCard";
import { cn } from "@/lib/utils";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { Tag } from "@/components/ui/Tag";
import { SourceIcon, sourceName } from "@/components/ui/SourceIcon";
import { assetStatus, moveStrength, QUALITY_HUMAN } from "@/lib/humanize";

function whyItMoves(q: AssetQuote, items: FeedItem[]): { text: string; catalyst?: FeedItem } {
  const name = ASSET_MAP[q.symbol]?.name ?? q.symbol;
  const dir = q.change1d > 0.05 ? `sube un ${formatPct(q.change1d, 1, false)}` : q.change1d < -0.05 ? `baja un ${formatPct(q.change1d, 1, false)}` : "apenas se mueve";
  const z = Math.abs(moveStrength(q));
  const intensity = z > 2 ? "Es un movimiento muy fuerte para lo que suele hacer" : z > 1 ? "Se mueve más de lo normal" : "Es un movimiento normal para este activo";
  const busy = q.relVolume >= 1.5 ? " y hoy se negocia mucho más de lo habitual" : q.relVolume && q.relVolume < 0.6 ? " y hoy se negocia poco" : "";
  const bull = items.filter((i) => i.sentiment === "bullish").length;
  const bear = items.filter((i) => i.sentiment === "bearish").length;
  const tone = !items.length
    ? "No hay noticias relevantes sobre él en las últimas 24 horas."
    : `Hay ${items.length} ${items.length === 1 ? "noticia o comentario" : "noticias y comentarios"} en 24 h, ${bull > bear ? "en su mayoría positivos" : bear > bull ? "en su mayoría negativos" : "con opiniones mixtas"}.`;
  const catalyst = items.find((i) => i.impact === "high") ?? items.find((i) => i.sentiment !== "neutral") ?? items[0];
  return { text: `${name} ${dir} hoy. ${intensity}${busy}. ${tone}`, catalyst };
}

export function AssetDrawer() {
  const { drawerSymbol, closeAsset, openNewTrade, openComposer, openShare } = useUI();
  const { t, requireAuth } = useSession();
  const { map } = useMarket();
  const { data: feed } = useFeed();
  const detail = useAssetDetail(drawerSymbol);
  const { isWatched, toggleWatch, addAlert, openPaper } = useUser();
  const { toast } = useToast();
  const [range, setRange] = useState<"24h" | "1m">("24h");
  const [more, setMore] = useState(false);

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
  const status = q ? assetStatus(q, { mentions: news.length, keyNews: news.some((n) => n.impact === "high") }) : null;

  const quickAlert = (kind: "UP_PCT" | "DOWN_PCT" | "HIGH_IMPACT_NEWS") => {
    addAlert({ symbol: drawerSymbol, kind, threshold: kind === "HIGH_IMPACT_NEWS" ? 0 : 3 });
    toast({ tone: "success", title: "Alerta creada", body: kind === "HIGH_IMPACT_NEWS" ? `Te avisaremos si hay una noticia clave de ${def?.name ?? drawerSymbol}` : `Te avisaremos si ${def?.name ?? drawerSymbol} ${kind === "UP_PCT" ? "sube" : "baja"} más de un 3% en el día` });
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/50 2xl:hidden" onClick={closeAsset} />
      <aside
        key={drawerSymbol}
        className="app-drawer fixed bottom-0 right-0 z-50 flex w-full animate-slide-in-right flex-col border-l border-line bg-surface shadow-xl shadow-black/40 sm:w-[440px]"
        aria-label={`Detalle de ${def?.name ?? drawerSymbol}`}
      >
        <header className="flex items-center gap-3 p-5 pb-3">
          <AssetLogo symbol={drawerSymbol} size={48} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-semibold leading-tight text-strong">{def?.name ?? drawerSymbol}</h2>
            <p className="mt-0.5 truncate text-xs text-dim">
              <span className="num">{drawerSymbol}</span> · {def ? SECTORS[def.sector].label : ""}
            </p>
          </div>
          <button onClick={() => toggleWatch(drawerSymbol)} className={cn("btn h-9 w-9 px-0", watched && "text-bear")} aria-pressed={watched} title={watched ? "Quitar de favoritos" : "Añadir a favoritos"}>
            <Heart className={cn("h-4 w-4", watched && "fill-current")} />
          </button>
          <button onClick={closeAsset} className="btn btn-ghost h-9 w-9 px-0" aria-label="Cerrar panel">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {!q ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-8 w-40" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : (
            <>
              <div className="space-y-4 px-5 pb-5">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <FlashPrice value={q.price} decimals={q.decimals} symbol={q.symbol} className="text-3xl font-semibold text-strong" />
                    <div className="mt-1 flex items-center gap-2">
                      <Change value={q.change1d} arrow className="text-sm font-medium" />
                      <span className="text-xs text-dim">hoy</span>
                    </div>
                  </div>
                  {status && <Tag tone={status.tone}>{status.label}</Tag>}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-dim" title={`${QUALITY_HUMAN[q.quality].hint} · Fuente: ${q.source}`}>
                    {QUALITY_HUMAN[q.quality].label}
                    {q.quality !== "simulated" && ` · ${q.source}`}
                  </span>
                  <Segmented
                    size="xs"
                    value={range}
                    onChange={setRange}
                    options={[
                      { value: "24h", label: "Hoy" },
                      { value: "1m", label: "1 mes" },
                    ]}
                  />
                </div>
                <PriceChart
                  data={range === "24h" ? q.spark : q.history}
                  decimals={q.decimals}
                  label={(i, n) => (range === "24h" ? `hace ${Math.round(((n - 1 - i) / (n - 1)) * 24)} h` : `hace ${n - 1 - i} días`)}
                />
                <button onClick={() => setMore((v) => !v)} className="flex items-center gap-1 text-xs text-dim hover:text-strong" aria-expanded={more}>
                  {more ? "Ocultar detalles" : "Ver más detalles"} <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", more && "rotate-180")} />
                </button>
                {more && (
                  <div className="grid animate-fade-in grid-cols-3 gap-3 text-xs">
                    {[
                      ["Semana", <Change key="w" value={q.change1w} />],
                      ["Mes", <Change key="m" value={q.change1m} />],
                      ["Valor en bolsa", q.sector === "macro" ? "—" : formatCompact(q.marketCap)],
                      ["Negociado 24 h", q.volume ? formatCompact(q.volume) : "—"],
                      ["Actividad vs. normal", q.relVolume ? formatMultiple(q.relVolume) : "—"],
                      ["Actualizado", new Date(q.updatedAt).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })],
                    ].map(([l, v]) => (
                      <div key={l as string} className="rounded-md border border-line-soft p-3">
                        <p className="text-[11px] text-dim">{l}</p>
                        <p className="num mt-1 text-sm text-fg">{v}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {why && (
                <section className="mx-5 rounded-md border border-line bg-canvas p-4">
                  <p className="mb-2 text-sm font-semibold text-strong">
                    ¿Por qué se mueve hoy?
                  </p>
                  <p className="text-sm leading-relaxed text-fg">{why.text}</p>
                  {why.catalyst && (
                    <div className="mt-3 flex items-start gap-2 text-xs text-muted">
                      <SourceIcon item={why.catalyst} size={18} className="mt-0.5" />
                      <span>
                        <span className="font-medium text-fg">{why.catalyst.title}</span> <span className="text-dim">· {sourceName(why.catalyst)}</span>
                      </span>
                    </div>
                  )}
                </section>
              )}

              <div className="grid grid-cols-2 gap-2 p-5">
                <button className="btn btn-primary h-10" onClick={() => openNewTrade({ symbol: drawerSymbol })}>
                  <Plus className="h-4 w-4" /> Publicar operación
                </button>
                <button
                  className="btn h-10"
                  onClick={() => {
                    openPaper({ symbol: drawerSymbol, side: "BUY", entryPrice: q.price, notional: 1000 });
                    toast({ tone: "success", title: "Añadido a tu cartera simulada", body: `Compra de ${def?.name ?? drawerSymbol} con 1.000 $ virtuales a ${formatPrice(q.price, q.decimals)}` });
                  }}
                >
                  <Wallet className="h-4 w-4" /> Simular compra
                </button>
                <button className="btn h-10" onClick={() => requireAuth() && openComposer({ attachment: { kind: "chart", symbol: drawerSymbol, price: q.price, change1d: q.change1d, range } })}>
                  <LineChart className="h-4 w-4" /> {t("asset.postChart")}
                </button>
                <button className="btn h-10" onClick={() => requireAuth() && openShare({ kind: "ticker", symbol: drawerSymbol })}>
                  <Send className="h-4 w-4" /> {t("asset.share")}
                </button>
                <div className="col-span-2 mt-1 flex flex-wrap items-center gap-1.5">
                  <Bell className="h-4 w-4 text-dim" />
                  <span className="text-xs text-dim">Avísame si:</span>
                  <button className="chip" onClick={() => quickAlert("UP_PCT")}>
                    sube +3%
                  </button>
                  <button className="chip" onClick={() => quickAlert("DOWN_PCT")}>
                    baja −3%
                  </button>
                  <button className="chip" onClick={() => quickAlert("HIGH_IMPACT_NEWS")}>
                    hay noticia clave
                  </button>
                </div>
              </div>

              <section className="border-t border-line pt-2">
                <p className="panel-title px-5 pt-3">
                  Quién lo tiene ahora
                </p>
                <div className="p-3">
                  {detail.isLoading ? (
                    <Skeleton className="m-2 h-10" />
                  ) : detail.data?.holders.length ? (
                    detail.data.holders.slice(0, 8).map((t) => {
                      const pnl = t.side === "BUY" ? (q.price / t.entryPrice - 1) * 100 : (1 - q.price / t.entryPrice) * 100;
                      return (
                        <Link key={t.id} href={`/trader/${t.username}#${t.id}`} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-hover">
                          <Avatar name={t.username} size={32} />
                          <span className="min-w-0 flex-1 truncate text-sm text-fg">{t.trader?.displayName ?? t.username}</span>
                          <SideBadge side={t.side} />
                          <Change value={pnl} digits={1} className="w-14 text-right text-xs font-medium" />
                        </Link>
                      );
                    })
                  ) : (
                    <p className="px-2 py-3 text-sm text-dim">Ningún inversor de la comunidad lo tiene ahora mismo.</p>
                  )}
                  {!!detail.data?.recent.length && (
                    <p className="px-2 pt-2 text-xs text-dim">
                      Últimos movimientos:{" "}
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

              <section className="border-t border-line pt-2">
                <p className="panel-title px-5 pt-3">{t("asset.conversation", { symbol: `$${drawerSymbol}` })}</p>
                <PostList feed="symbol" symbol={drawerSymbol} limit={5} empty={<p className="px-5 py-4 text-sm text-dim">{t("asset.noConversation")}</p>} />
              </section>

              <section className="border-t border-line pt-2">
                <p className="panel-title px-5 pt-3">
                  Noticias de hoy
                </p>
                <div className="pt-1">
                  {news.length ? (
                    news.slice(0, 10).map((it) => <FeedCard key={it.id} item={it} quotes={map} dense />)
                  ) : (
                    <p className="px-5 py-4 text-sm text-dim">No hay noticias suyas en las últimas 24 horas.</p>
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
