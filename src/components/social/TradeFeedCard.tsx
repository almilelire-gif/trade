"use client";
// Tarjeta social de una operación publicada: quién, qué y por qué.
import { useMemo, useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle, Send } from "lucide-react";
import { useSession } from "@/components/providers/Session";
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
import { cn } from "@/lib/utils";

export function SideBadge({ side, size = "sm" }: { side: "BUY" | "SELL"; size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-[3px] font-semibold uppercase tracking-[0.04em]",
        size === "md" ? "h-7 px-3 text-xs" : "h-[22px] px-2 text-[11px]",
        side === "BUY" ? "bg-bull-strong/15 text-bull" : "bg-bear-strong/15 text-bear",
      )}
    >
      {side === "BUY" ? "Compra" : "Venta"}
    </span>
  );
}

export function StyleBadge({ style }: { style: keyof typeof STYLE_HUMAN }) {
  return <span className="inline-flex h-5 shrink-0 items-center whitespace-nowrap rounded-[3px] bg-hover px-2 text-[11px] text-muted">{STYLE_HUMAN[style].label}</span>;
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
  const { hydrated, isLiked, setLiked } = useUser();
  const { requireAuth, t: tr } = useSession();
  const { toast } = useToast();
  const liked = hydrated && isLiked(t.id);
  const [delta, setDelta] = useState(0);
  const toggle = async () => {
    if (!requireAuth()) return;
    const next = !liked;
    setLiked(t.id, next);
    setDelta((d) => d + (next ? 1 : -1));
    try {
      const r = await postJSON<{ likeCount: number }>(`/api/trades/${t.id}/like`, { like: next });
      setDelta(r.likeCount - t.likeCount);
    } catch (err) {
      setLiked(t.id, !next);
      setDelta((d) => d - (next ? 1 : -1));
      toast({ tone: "error", title: tr.err(err) });
    }
  };
  return { liked, count: Math.max(0, t.likeCount + delta), toggle };
}

export function TradeFeedCard({ t, quotes, showTrader = true, traderReturn }: { t: TradeView; quotes: Record<string, AssetQuote>; showTrader?: boolean; traderReturn?: number }) {
  const copy = useCopyTrade();
  const { openAsset, openShare } = useUI();
  const like = useLike(t);
  const { requireAuth } = useSession();
  const live = quotes[t.symbol];
  const current = live?.price ?? t.currentPrice;
  const closed = t.status === "CLOSED";
  const pnl = closed ? t.pnlPct : t.side === "BUY" ? (current / t.entryPrice - 1) * 100 : (1 - current / t.entryPrice) * 100;
  const name = t.trader?.displayName ?? t.username;
  const horizon = HORIZON_HUMAN[t.horizon];

  return (
    <article className="flex h-full flex-col rounded-md border border-line bg-surface p-5 transition-colors hover:border-line-strong">
      {showTrader && (
        <header className="flex items-center gap-3">
          <Link href={`/trader/${t.username}`} className="shrink-0">
            <Avatar name={t.username} size={38} />
          </Link>
          <div className="min-w-0 flex-1">
            <Link href={`/trader/${t.username}`} className="block truncate text-[15px] font-medium text-strong hover:underline">
              {name}
            </Link>
            <p className="truncate text-xs text-dim">
              @{t.username} · <TimeAgo iso={closed ? t.closedAt! : t.openedAt} />
            </p>
          </div>
          {traderReturn != null && (
            <span className="shrink-0 text-right" title="Rentabilidad total de su cartera simulada">
              <Change value={traderReturn} digits={1} className="text-sm font-semibold" />
            </span>
          )}
        </header>
      )}

      <button onClick={() => openAsset(t.symbol)} className={cn("group flex items-center gap-3 text-left", showTrader && "mt-[18px]")}>
        <AssetLogo symbol={t.symbol} size={40} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-medium text-strong group-hover:underline">{live?.name ?? t.symbol}</span>
          <span className="num text-xs text-dim">{t.symbol}</span>
        </span>
        <SideBadge side={t.side} />
      </button>

      <dl className="mt-3.5 flex flex-wrap gap-x-7 gap-y-2">
        <div>
          <dt className="text-xs text-dim">Entrada</dt>
          <dd className="num mt-0.5 text-sm font-medium text-fg">{formatPrice(t.entryPrice)}</dd>
        </div>
        <div>
          <dt className="text-xs text-dim">Plazo</dt>
          <dd className="mt-0.5 text-sm font-medium text-fg" title={horizon.hint}>
            {horizon.label}
          </dd>
        </div>
        <div title={closed ? "Resultado final de la operación" : "Resultado hasta ahora"}>
          <dt className="text-xs text-dim">{closed ? "Resultado" : "Desde la entrada"}</dt>
          <dd className="mt-0.5 text-sm font-medium">
            <Change value={pnl} digits={1} />
          </dd>
        </div>
      </dl>

      <p className="mt-3.5 flex-1 text-sm leading-relaxed text-soft">{t.thesis}</p>

      <footer className="mt-4 flex flex-wrap items-center gap-1 border-t border-line-soft pt-3 text-[13px]">
        <button
          onClick={like.toggle}
          className={cn("inline-flex h-8 items-center gap-1.5 rounded-md px-2 transition-colors hover:bg-hover", like.liked ? "text-bear" : "text-muted hover:text-strong")}
          aria-pressed={like.liked}
          title={like.liked ? "Quitar Me gusta" : "Me gusta"}
        >
          <Heart className={cn("h-4 w-4", like.liked && "fill-current")} strokeWidth={1.8} /> <span className="num">{like.count}</span>
        </button>
        <Link href={`/trader/${t.username}#${t.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-muted transition-colors hover:bg-hover hover:text-strong" title="Comentarios">
          <MessageCircle className="h-4 w-4" strokeWidth={1.8} /> <span className="num">{t.commentCount}</span>
        </Link>
        <button
          onClick={() => requireAuth() && openShare({ kind: "trade", tradeId: t.id })}
          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-muted transition-colors hover:bg-hover hover:text-strong"
          title="Enviar por mensaje"
        >
          <Send className="h-4 w-4" strokeWidth={1.8} />
        </button>
        <span className="ml-auto flex items-center gap-1.5">
          {showTrader && (
            <Link href={`/trader/${t.username}`} className="btn btn-ghost h-8 px-2.5">
              Ver perfil
            </Link>
          )}
          {!closed && (
            <button onClick={() => copy(t, current)} className="btn h-8 px-3" title="Copia esta idea en tu cartera simulada (sin dinero real)">
              Simular en mi cartera
            </button>
          )}
        </span>
      </footer>
    </article>
  );
}
