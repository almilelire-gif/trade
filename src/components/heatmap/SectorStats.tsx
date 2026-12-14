"use client";
import { useMemo } from "react";
import { BarChart3, TrendingDown, TrendingUp } from "lucide-react";
import { useMarket } from "@/hooks/queries";
import { useUI } from "@/components/providers/UIState";
import { SECTORS, SECTOR_ORDER } from "@/lib/assets";
import { formatPct, formatPrice } from "@/lib/format";
import { Change } from "@/components/ui/Price";
import { Skeleton } from "@/components/ui/Skeleton";
import type { AssetQuote } from "@/lib/types";

/** Rendimiento por sector ponderado por capitalización (barras divergentes desde 0). */
export function SectorStats() {
  const { quotes, isLoading } = useMarket();
  const rows = useMemo(
    () =>
      SECTOR_ORDER.map((s) => {
        const items = quotes.filter((q) => q.sector === s);
        const cap = items.reduce((a, q) => a + q.marketCap, 0) || 1;
        const w = (k: "change1d" | "change1w" | "change1m") => items.reduce((a, q) => a + q[k] * (q.marketCap / cap), 0);
        return { s, d: w("change1d"), wk: w("change1w"), m: w("change1m"), n: items.length };
      }),
    [quotes],
  );
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.d)));
  return (
    <section className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <BarChart3 className="h-3.5 w-3.5" /> Sectores (pond. por cap.)
        </div>
        <span className="text-[10px] text-dim">1D · 1W · 1M</span>
      </div>
      <div className="p-2">
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="mb-2 h-6" />)
          : rows.map((r) => (
              <div key={r.s} className="grid grid-cols-[96px_1fr_52px_52px] items-center gap-2 rounded px-1 py-1.5 text-xs hover:bg-elevated/50">
                <span className="truncate text-muted">{SECTORS[r.s].label}</span>
                <span className="relative h-2 rounded-sm bg-canvas" aria-label={formatPct(r.d)}>
                  <span className="absolute left-1/2 top-0 h-2 w-px bg-line-strong" />
                  <span
                    className={`absolute top-0 h-2 rounded-sm ${r.d >= 0 ? "bg-bull" : "bg-bear"}`}
                    style={r.d >= 0 ? { left: "50%", width: `${(r.d / max) * 50}%` } : { right: "50%", width: `${(-r.d / max) * 50}%` }}
                  />
                </span>
                <Change value={r.d} className="text-right font-medium" />
                <span className="text-right text-[10px]">
                  <Change value={r.wk} digits={1} />
                </span>
              </div>
            ))}
      </div>
    </section>
  );
}

export function GainersLosers() {
  const { quotes, isLoading } = useMarket();
  const { openAsset, marketFilter } = useUI();
  const list = quotes.filter((q) => marketFilter === "all" || SECTORS[q.sector].filter === marketFilter);
  const sorted = [...list].sort((a, b) => b.change1d - a.change1d);
  const Row = ({ q }: { q: AssetQuote }) => (
    <button onClick={() => openAsset(q.symbol)} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-elevated/60">
      <span className="num w-14 text-left font-semibold">{q.symbol}</span>
      <span className="min-w-0 flex-1 truncate text-left text-dim">{q.name}</span>
      <span className="num text-muted">{formatPrice(q.price, q.decimals)}</span>
      <Change value={q.change1d} className="w-16 text-right font-medium" />
    </button>
  );
  return (
    <section className="panel">
      <div className="grid grid-cols-1 divide-y divide-line">
        <div className="p-1">
          <p className="panel-title px-2 py-2">
            <TrendingUp className="h-3.5 w-3.5 text-bull" /> Mayores subidas
          </p>
          {isLoading ? <Skeleton className="m-2 h-24" /> : sorted.slice(0, 5).map((q) => <Row key={q.symbol} q={q} />)}
        </div>
        <div className="p-1">
          <p className="panel-title px-2 py-2">
            <TrendingDown className="h-3.5 w-3.5 text-bear" /> Mayores caídas
          </p>
          {isLoading ? <Skeleton className="m-2 h-24" /> : sorted.slice(-5).reverse().map((q) => <Row key={q.symbol} q={q} />)}
        </div>
      </div>
    </section>
  );
}
