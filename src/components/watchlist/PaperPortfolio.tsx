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
import { AssetLogo } from "@/components/ui/AssetLogo";
import { SectionHeader } from "@/components/ui/PageHeader";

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
      <SectionHeader icon={Wallet} tone="blue" title="Mi cartera simulada" subtitle="Practica sin riesgo: dinero virtual con precios reales" />
      <div className="mx-5 mb-4 grid grid-cols-3 gap-3">
        {[
          ["Invertido", `${formatPrice(invested, 0)} $`, null],
          ["Ganancia abierta", `${pnlOpen >= 0 ? "+" : ""}${formatPrice(pnlOpen, 2)} $`, pnlOpen],
          ["Ganancia cerrada", `${pnlClosed >= 0 ? "+" : ""}${formatPrice(pnlClosed, 2)} $`, pnlClosed],
        ].map(([l, v, n]) => (
          <div key={l as string} className="rounded-xl bg-canvas p-3">
            <p className="text-xs text-dim">{l}</p>
            <p className={`num mt-1 text-base font-semibold ${n == null ? "text-fg" : (n as number) >= 0 ? "text-bull" : "text-bear"}`}>{v}</p>
          </div>
        ))}
      </div>
      {!rows.length ? (
        <EmptyState icon={Wallet} title="Tu cartera está vacía" body="Pulsa “Simular en mi cartera” en cualquier operación de la comunidad, o “Simular compra” en la ficha de un activo." />
      ) : (
        <ul className="px-3 pb-3">
          {rows.map(({ p, px, ret }) => (
            <li key={p.id} className={`flex items-center gap-3 rounded-xl px-2 py-2.5 ${p.closedAt ? "opacity-60" : ""}`}>
              <button onClick={() => openAsset(p.symbol)} className="shrink-0">
                <AssetLogo symbol={p.symbol} size={36} />
              </button>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <button onClick={() => openAsset(p.symbol)} className="truncate text-sm font-semibold hover:underline">
                    {map[p.symbol]?.name ?? p.symbol}
                  </button>
                  <SideBadge side={p.side} />
                </span>
                <span className="mt-0.5 block text-xs text-dim">
                  <span className="num">{formatPrice(p.notional, 0)} $</span> a <span className="num">{formatPrice(p.entryPrice)}</span>
                  {p.copiedFrom && (
                    <>
                      {" "}
                      · idea de{" "}
                      <Link href={`/trader/${p.copiedFrom}`} className="hover:underline">
                        @{p.copiedFrom}
                      </Link>
                    </>
                  )}
                </span>
              </span>
              <span className="text-right">
                <Change value={ret * 100} digits={1} className="block text-sm font-semibold" />
                <span className="num text-[11px] text-dim">{p.closedAt ? "cerrada" : formatPrice(px)}</span>
              </span>
              {!p.closedAt && (
                <button onClick={() => closePaper(p.id, map[p.symbol]?.price ?? p.entryPrice)} className="btn h-8 px-3">
                  Cerrar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
