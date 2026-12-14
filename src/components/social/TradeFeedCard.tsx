"use client";
import Link from "next/link";
import { Copy, MessageCircle } from "lucide-react";
import type { AssetQuote, TradeView } from "@/lib/types";
import { useUser } from "@/components/providers/UserState";
import { useToast } from "@/components/providers/Toaster";
import { Avatar } from "@/components/ui/Avatar";
import { TickerPill } from "@/components/ui/TickerPill";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { Change } from "@/components/ui/Price";
import { PortfolioTypeBadge } from "@/components/ui/Disclaimer";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { HORIZON_LABEL } from "./labels";

export function SideBadge({ side }: { side: "BUY" | "SELL" }) {
  return (
    <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider", side === "BUY" ? "bg-bull/15 text-bull" : "bg-bear/15 text-bear")}>
      {side === "BUY" ? "COMPRA" : "VENTA"}
    </span>
  );
}

export function useCopyTrade() {
  const { openPaper } = useUser();
  const { toast } = useToast();
  return (t: Pick<TradeView, "symbol" | "side" | "username">, price: number) => {
    openPaper({ symbol: t.symbol, side: t.side, entryPrice: price, notional: 1000, copiedFrom: t.username });
    toast({ tone: "success", title: `Copia simulada: ${t.side === "BUY" ? "COMPRA" : "VENTA"} ${t.symbol}`, body: `1.000 $ virtuales a ${formatPrice(price)} en tu cartera virtual.` });
  };
}

export function TradeFeedCard({ t, quotes, showTrader = true }: { t: TradeView; quotes: Record<string, AssetQuote>; showTrader?: boolean }) {
  const copy = useCopyTrade();
  const live = quotes[t.symbol];
  const current = live?.price ?? t.currentPrice;
  const pnl = t.status === "CLOSED" ? t.pnlPct : t.side === "BUY" ? (current / t.entryPrice - 1) * 100 : (1 - current / t.entryPrice) * 100;
  const closed = t.status === "CLOSED";
  return (
    <article className="border-b border-line/70 px-3 py-3 transition-colors hover:bg-elevated/40">
      <div className="flex items-start gap-3">
        {showTrader && (
          <Link href={`/trader/${t.username}`} className="shrink-0">
            <Avatar name={t.trader?.displayName ?? t.username} color={t.trader?.avatarColor ?? "#3B82F6"} size={32} />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
            {showTrader && (
              <Link href={`/trader/${t.username}`} className="font-semibold text-fg hover:underline">
                {t.trader?.displayName ?? t.username}
              </Link>
            )}
            <span className="text-dim">{closed ? "cerró" : "abrió"}</span>
            <SideBadge side={t.side} />
            <TickerPill symbol={t.symbol} quote={live} />
            {showTrader && t.trader && <PortfolioTypeBadge type={t.trader.portfolioType} />}
            <TimeAgo iso={closed ? t.closedAt! : t.openedAt} className="ml-auto text-[11px] text-dim" />
          </div>
          <p className="mt-1.5 text-[13px] leading-snug text-muted">{t.thesis}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-dim">
            <span>
              Entrada <span className="num text-fg">{formatPrice(t.entryPrice)}</span>
            </span>
            <span>
              {closed ? "Salida" : "Actual"} <span className="num text-fg">{formatPrice(closed ? t.exitPrice! : current)}</span>
            </span>
            <span>
              P&amp;L <Change value={pnl} className="font-semibold" />
            </span>
            <span>
              Cartera <span className="num text-fg">{t.allocationPct}%</span>
            </span>
            <span>{HORIZON_LABEL[t.horizon]}</span>
            <span className="ml-auto flex items-center gap-1">
              <Link href={`/trader/${t.username}#${t.id}`} className="btn btn-ghost h-6 px-1.5 text-[11px]" title="Comentarios">
                <MessageCircle className="h-3.5 w-3.5" /> <span className="num">{t.commentCount}</span>
              </Link>
              {!closed && (
                <button onClick={() => copy(t, current)} className="btn h-6 px-2 text-[11px]" title="Simular copia en mi cartera virtual (sin riesgo)">
                  <Copy className="h-3 w-3" /> Simular copia
                </button>
              )}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
