"use client";
import { Fragment, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Lock, MessageCircle } from "lucide-react";
import type { AssetQuote, TradeView } from "@/lib/types";
import { postJSON } from "@/hooks/queries";
import { useUser } from "@/components/providers/UserState";
import { useToast } from "@/components/providers/Toaster";
import { useUI } from "@/components/providers/UIState";
import { Segmented } from "@/components/ui/Segmented";
import { Change } from "@/components/ui/Price";
import { formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CommentsThread } from "./CommentsThread";
import { SideBadge, useCopyTrade } from "./TradeFeedCard";
import { HORIZON_LABEL } from "./labels";

export function TradeHistory({ trades, quotes, owner }: { trades: TradeView[]; quotes: Record<string, AssetQuote>; owner: string }) {
  const [tab, setTab] = useState<"OPEN" | "CLOSED">("OPEN");
  const [expanded, setExpanded] = useState<string | null>(null);
  const { handle } = useUser();
  const { openAsset } = useUI();
  const { toast } = useToast();
  const qc = useQueryClient();
  const copy = useCopyTrade();
  const isOwner = handle === owner;

  useEffect(() => {
    const id = typeof window !== "undefined" ? window.location.hash.slice(1) : "";
    const t = trades.find((x) => x.id === id);
    if (t) {
      setTab(t.status);
      setExpanded(id);
    }
  }, [trades]);

  const list = trades.filter((t) => t.status === tab).sort((a, b) => (b.closedAt ?? b.openedAt).localeCompare(a.closedAt ?? a.openedAt));

  const close = async (t: TradeView) => {
    try {
      await postJSON(`/api/trades/${t.id}/close`, { username: handle });
      await Promise.all(["trader", "trades", "leaderboard"].map((k) => qc.invalidateQueries({ queryKey: [k] })));
      toast({ tone: "success", title: `Operación cerrada: ${t.symbol}` });
    } catch (e) {
      toast({ tone: "error", title: "No se pudo cerrar", body: (e as Error).message });
    }
  };

  return (
    <section className="panel">
      <div className="panel-header">
        <div className="panel-title">
          Historial de operaciones
          <span title="Los trades publicados no se pueden borrar" className="flex items-center gap-1 font-normal normal-case tracking-normal text-dim">
            <Lock className="h-3 w-3" /> inmutable
          </span>
        </div>
        <Segmented
          size="xs"
          value={tab}
          onChange={setTab}
          options={[
            { value: "OPEN", label: `Abiertas (${trades.filter((t) => t.status === "OPEN").length})` },
            { value: "CLOSED", label: `Cerradas (${trades.filter((t) => t.status === "CLOSED").length})` },
          ]}
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-xs">
          <thead className="text-[10px] uppercase tracking-wider text-dim">
            <tr className="border-b border-line">
              <th className="py-2 pl-3 text-left font-medium">Activo</th>
              <th className="px-2 text-left font-medium">Lado</th>
              <th className="px-2 text-right font-medium">Entrada</th>
              <th className="px-2 text-right font-medium">{tab === "OPEN" ? "Actual" : "Salida"}</th>
              <th className="px-2 text-right font-medium">P&amp;L</th>
              <th className="px-2 text-right font-medium">% Cart.</th>
              <th className="px-2 text-left font-medium">Horizonte</th>
              <th className="px-2 text-left font-medium">{tab === "OPEN" ? "Abierta" : "Cerrada"}</th>
              <th className="pr-3" />
            </tr>
          </thead>
          <tbody>
            {list.map((t) => {
              const live = quotes[t.symbol]?.price ?? t.currentPrice;
              const pnl = t.status === "CLOSED" ? t.pnlPct : t.side === "BUY" ? (live / t.entryPrice - 1) * 100 : (1 - live / t.entryPrice) * 100;
              const open = expanded === t.id;
              return (
                <Fragment key={t.id}>
                  <tr id={t.id} className={cn("border-b border-line/60 hover:bg-elevated/40", open && "bg-elevated/40")}>
                    <td className="py-2.5 pl-3">
                      <button onClick={() => openAsset(t.symbol)} className="num font-semibold hover:underline">
                        {t.symbol}
                      </button>
                    </td>
                    <td className="px-2">
                      <SideBadge side={t.side} />
                    </td>
                    <td className="num px-2 text-right">{formatPrice(t.entryPrice)}</td>
                    <td className="num px-2 text-right">{formatPrice(t.status === "CLOSED" ? t.exitPrice! : live)}</td>
                    <td className="px-2 text-right">
                      <Change value={pnl} className="font-semibold" />
                    </td>
                    <td className="num px-2 text-right">{t.allocationPct}%</td>
                    <td className="px-2 text-muted">{HORIZON_LABEL[t.horizon]}</td>
                    <td className="num px-2 text-muted">{formatDate(t.status === "CLOSED" ? t.closedAt! : t.openedAt)}</td>
                    <td className="py-2 pr-3">
                      <div className="flex justify-end gap-1">
                        {t.status === "OPEN" && isOwner && (
                          <button onClick={() => close(t)} className="btn h-6 px-2 text-[11px]">
                            Cerrar
                          </button>
                        )}
                        {t.status === "OPEN" && !isOwner && (
                          <button onClick={() => copy(t, live)} className="btn h-6 px-2 text-[11px]">
                            Simular copia
                          </button>
                        )}
                        <button onClick={() => setExpanded(open ? null : t.id)} className="btn btn-ghost h-6 px-1.5 text-[11px]" aria-expanded={open}>
                          <MessageCircle className="h-3.5 w-3.5" /> <span className="num">{t.commentCount}</span>
                          <ChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  {open && (
                    <tr className="border-b border-line/60 bg-elevated/20">
                      <td colSpan={9} className="space-y-2 px-3 py-3">
                        <p className="text-[13px] text-fg">
                          <span className="text-dim">Tesis: </span>
                          {t.thesis}
                        </p>
                        <CommentsThread tradeId={t.id} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
        {!list.length && <p className="p-8 text-center text-xs text-dim">{tab === "OPEN" ? "Sin posiciones abiertas." : "Todavía no hay operaciones cerradas."}</p>}
      </div>
    </section>
  );
}
