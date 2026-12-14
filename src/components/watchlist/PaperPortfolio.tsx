"use client";
import Link from "next/link";
import { Wallet } from "lucide-react";
import { useUser } from "@/components/providers/UserState";
import { useMarket } from "@/hooks/queries";
import { useUI } from "@/components/providers/UIState";
import { Change } from "@/components/ui/Price";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatPrice } from "@/lib/format";
import { SideBadge } from "@/components/social/TradeFeedCard";

export function PaperPortfolio() {
  const { paper, closePaper } = useUser();
  const { map } = useMarket();
  const { openAsset } = useUI();

  const rows = paper.map((p) => {
    const px = p.exitPrice ?? map[p.symbol]?.price ?? p.entryPrice;
    const ret = p.side === "BUY" ? px / p.entryPrice - 1 : 1 - px / p.entryPrice;
    return { p, px, ret, pnl: ret * p.notional };
  });
  const open = rows.filter((r) => !r.p.closedAt);
  const invested = open.reduce((s, r) => s + r.p.notional, 0);
  const pnlOpen = open.reduce((s, r) => s + r.pnl, 0);
  const pnlClosed = rows.filter((r) => r.p.closedAt).reduce((s, r) => s + r.pnl, 0);

  return (
    <section className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <Wallet className="h-3.5 w-3.5" /> Mi cartera virtual
          <span className="rounded border border-brand/30 bg-brand/10 px-1.5 text-[10px] text-[#60a5fa]">SIMULADA</span>
        </div>
      </div>
      <div className="grid grid-cols-3 divide-x divide-line border-b border-line text-xs">
        {[
          ["Invertido", `${formatPrice(invested, 0)} $`, null],
          ["P&L abierto", `${pnlOpen >= 0 ? "+" : ""}${formatPrice(pnlOpen, 2)} $`, pnlOpen],
          ["P&L realizado", `${pnlClosed >= 0 ? "+" : ""}${formatPrice(pnlClosed, 2)} $`, pnlClosed],
        ].map(([l, v, n]) => (
          <div key={l as string} className="p-3">
            <p className="text-[10px] text-dim">{l}</p>
            <p className={`num mt-0.5 text-sm font-semibold ${n == null ? "text-fg" : (n as number) >= 0 ? "text-bull" : "text-bear"}`}>{v}</p>
          </div>
        ))}
      </div>
      {!rows.length ? (
        <EmptyState icon={Wallet} title="Sin posiciones virtuales" body="Usa “Simular copia” en la actividad de traders o “Simular compra” en la ficha de un activo para probar estrategias sin riesgo." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-xs">
            <thead className="text-[10px] uppercase tracking-wider text-dim">
              <tr className="border-b border-line">
                <th className="py-2 pl-3 text-left font-medium">Activo</th>
                <th className="px-2 text-left font-medium">Lado</th>
                <th className="px-2 text-right font-medium">Entrada</th>
                <th className="px-2 text-right font-medium">Actual/Salida</th>
                <th className="px-2 text-right font-medium">P&amp;L</th>
                <th className="px-2 text-left font-medium">Origen</th>
                <th className="pr-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ p, px, ret }) => (
                <tr key={p.id} className={`border-b border-line/60 ${p.closedAt ? "opacity-60" : ""}`}>
                  <td className="py-2 pl-3">
                    <button onClick={() => openAsset(p.symbol)} className="num font-semibold hover:underline">
                      {p.symbol}
                    </button>
                    <span className="num ml-2 text-dim">{formatPrice(p.notional, 0)} $</span>
                  </td>
                  <td className="px-2">
                    <SideBadge side={p.side} />
                  </td>
                  <td className="num px-2 text-right">{formatPrice(p.entryPrice)}</td>
                  <td className="num px-2 text-right">{formatPrice(px)}</td>
                  <td className="px-2 text-right">
                    <Change value={ret * 100} className="font-semibold" />
                  </td>
                  <td className="px-2 text-muted">
                    {p.copiedFrom ? (
                      <Link href={`/trader/${p.copiedFrom}`} className="hover:underline">
                        @{p.copiedFrom}
                      </Link>
                    ) : (
                      "Manual"
                    )}
                  </td>
                  <td className="py-2 pr-3 text-right">
                    {!p.closedAt && (
                      <button onClick={() => closePaper(p.id, map[p.symbol]?.price ?? p.entryPrice)} className="btn h-6 px-2 text-[11px]">
                        Cerrar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
