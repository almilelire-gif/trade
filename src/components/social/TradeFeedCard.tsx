"use client";
// Tarjeta social de una operación publicada: quién, qué y por qué.
import { useMemo, useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle, Wallet } from "lucide-react";
import type { AssetQuote, TradeView } from "@/lib/types";
import { useUser } from "@/components/providers/UserState";
import { useToast } from "@/components/providers/Toaster";
import { useLeaderboard, postJSON } from "@/hooks/queries";
import { Avatar } from "@/components/ui/Avatar";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { Change } from "@/components/ui/Price";
import { useUI } from "@/components/providers/UIState";
import { formatPrice } from "@/lib/format";
import { HORIZON_HUMAN, STYLE_HUMAN } from "@/lib/humanize";
import { CHIP_TONES } from "@/components/ui/IconChip";
import { cn } from "@/lib/utils";

export function SideBadge({ side, size = "sm" }: { side: "BUY" | "SELL"; size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-semibold tracking-wide",
        size === "md" ? "h-7 px-3 text-xs" : "h-5 px-2 text-[10px]",
        side === "BUY" ? "bg-bull/15 text-emerald-400" : "bg-bear/15 text-red-400",
      )}
    >
      {side === "BUY" ? "COMPRA" : "VENTA"}
    </span>
  );
}

export function StyleBadge({ style }: { style: keyof typeof STYLE_HUMAN }) {
  const s = STYLE_HUMAN[style];
  const tone = { blue: CHIP_TONES.blue, violet: CHIP_TONES.violet, emerald: CHIP_TONES.emerald, amber: CHIP_TONES.amber }[s.tone];
  return <span className={cn("inline-flex h-5 shrink-0 items-center whitespace-nowrap rounded-full px-2 text-[10px] font-medium", tone)}>{s.label}</span>;
}

export function useCopyTrade() {
  const { openPaper } = useUser();
  const { toast } = useToast();
  return (t: Pick<TradeView, "symbol" | "side" | "username">, price: number) => {
    openPaper({ symbol: t.symbol, side: t.side, entryPrice: price, notional: 1000, copiedFrom: t.username });
    toast({ tone: "success", title: `Añadido a tu cartera simulada`, body: `${t.side === "BUY" ? "Compra" : "Venta"} de ${t.symbol} con 1.000 $ virtuales a ${formatPrice(price)}. Sin dinero real.` });
  };
}

/** Rentabilidad global de cada inversor (del ranking), para mostrarla en sus tarjetas. */
export function useTraderReturns() {
  const { data } = useLeaderboard();
  return useMemo(() => Object.fromEntries((data ?? []).map((t) => [t.username, t.stats.totalReturn])) as Record<string, number>, [data]);
}

function useLike(t: TradeView) {
  const { handle, hydrated, isLiked, setLiked } = useUser();
  const { toast } = useToast();
  const liked = hydrated && isLiked(t.id);
  const [delta, setDelta] = useState(0);
  const toggle = async () => {
    if (!handle) return;
    const next = !liked;
    setLiked(t.id, next);
    setDelta((d) => d + (next ? 1 : -1));
    try {
      const r = await postJSON<{ likeCount: number }>(`/api/trades/${t.id}/like`, { username: handle, like: next });
      setDelta(r.likeCount - t.likeCount);
    } catch (err) {
      setLiked(t.id, !next);
      setDelta((d) => d - (next ? 1 : -1));
      toast({ tone: "error", title: "No se pudo guardar", body: err instanceof Error ? err.message : undefined });
    }
  };
  return { liked, count: Math.max(0, t.likeCount + delta), toggle };
}

export function TradeFeedCard({ t, quotes, showTrader = true, traderReturn }: { t: TradeView; quotes: Record<string, AssetQuote>; showTrader?: boolean; traderReturn?: number }) {
  const copy = useCopyTrade();
  const { openAsset } = useUI();
  const like = useLike(t);
  const live = quotes[t.symbol];
  const current = live?.price ?? t.currentPrice;
  const closed = t.status === "CLOSED";
  const pnl = closed ? t.pnlPct : t.side === "BUY" ? (current / t.entryPrice - 1) * 100 : (1 - current / t.entryPrice) * 100;
  const name = t.trader?.displayName ?? t.username;
  const horizon = HORIZON_HUMAN[t.horizon];

  return (
    <article className="flex h-full flex-col rounded-2xl border border-line/70 bg-surface p-5 transition-colors hover:border-line-strong">
      {showTrader && (
        <header className="flex items-center gap-3">
          <Link href={`/trader/${t.username}`} className="shrink-0">
            <Avatar name={t.username} color={t.trader?.avatarColor ?? "#3B82F6"} size={40} />
          </Link>
          <div className="min-w-0 flex-1">
            <Link href={`/trader/${t.username}`} className="block truncate text-sm font-semibold text-fg hover:underline">
              {name}
            </Link>
            <p className="flex items-center gap-1.5 text-xs text-dim">
              {traderReturn != null && (
                <span title="Rentabilidad total de su cartera simulada">
                  <Change value={traderReturn} digits={1} className="font-medium" /> total
                </span>
              )}
              {traderReturn != null && <span aria-hidden>·</span>}
              <TimeAgo iso={closed ? t.closedAt! : t.openedAt} />
            </p>
          </div>
          {t.trader && <StyleBadge style={t.trader.style} />}
        </header>
      )}

      <button onClick={() => openAsset(t.symbol)} className={cn("flex items-center gap-4 rounded-xl bg-canvas/60 p-4 text-left transition-colors hover:bg-canvas", showTrader && "mt-4")}>
        <AssetLogo symbol={t.symbol} size={48} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-base font-semibold">{live?.name ?? t.symbol}</span>
            <SideBadge side={t.side} />
          </div>
          <p className="mt-1 text-xs text-muted">
            Entrada <span className="num font-medium text-fg">{formatPrice(t.entryPrice)}</span>
            <span className="mx-1.5 text-dim">·</span>
            <span title={horizon.hint}>{horizon.label}</span>
          </p>
        </div>
        <div className="shrink-0 text-right" title={closed ? "Resultado final de la operación" : "Resultado hasta ahora"}>
          <p className="text-[10px] text-dim">{closed ? "Cerrada" : "Ahora"}</p>
          <Change value={pnl} digits={1} className="text-sm font-semibold" />
        </div>
      </button>

      <p className="mt-4 flex-1 text-[15px] leading-relaxed text-muted">{t.thesis}</p>

      <footer className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/50 pt-3">
        <button
          onClick={like.toggle}
          className={cn("inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm transition-colors hover:bg-elevated", like.liked ? "text-pink-400" : "text-dim hover:text-fg")}
          aria-pressed={like.liked}
          title={like.liked ? "Quitar Me gusta" : "Me gusta"}
        >
          <Heart className={cn("h-4 w-4", like.liked && "fill-current")} /> <span className="num">{like.count}</span>
        </button>
        <Link href={`/trader/${t.username}#${t.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm text-dim transition-colors hover:bg-elevated hover:text-fg" title="Comentarios">
          <MessageCircle className="h-4 w-4" /> <span className="num">{t.commentCount}</span>
        </Link>
        <span className="ml-auto flex items-center gap-2">
          {showTrader && (
            <Link href={`/trader/${t.username}`} className="btn btn-ghost">
              Ver perfil
            </Link>
          )}
          {!closed && (
            <button onClick={() => copy(t, current)} className="btn" title="Copia esta idea en tu cartera simulada (sin dinero real)">
              <Wallet className="h-4 w-4" /> Simular en mi cartera
            </button>
          )}
        </span>
      </footer>
    </article>
  );
}
