"use client";
import { useMemo } from "react";
import { BarChart3, TrendingDown, TrendingUp } from "lucide-react";
import { useMarket } from "@/hooks/queries";
import { useUI } from "@/components/providers/UIState";
import { SECTORS, SECTOR_ORDER } from "@/lib/assets";
import { formatPct } from "@/lib/format";
import { Change } from "@/components/ui/Price";
import { Skeleton } from "@/components/ui/Skeleton";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { SectionHeader } from "@/components/ui/PageHeader";
import type { AssetQuote } from "@/lib/types";

/** Rendimiento de hoy por sector, ponderado por tamaño (barras divergentes desde 0). */
export function SectorStats() {
  const { quotes, isLoading } = useMarket();
  const rows = useMemo(
    () =>
      SECTOR_ORDER.map((s) => {
        const items = quotes.filter((q) => q.sector === s);
        const cap = items.reduce((a, q) => a + q.marketCap, 0) || 1;
        return { s, d: items.reduce((a, q) => a + q.change1d * (q.marketCap / cap), 0) };
      }).sort((a, b) => b.d - a.d),
    [quotes],
  );
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.d)));
  return (
    <section className="panel">
      <SectionHeader icon={BarChart3} tone="blue" title="Sectores hoy" subtitle="Media ponderada por el tamaño de cada empresa" />
      <div className="space-y-1 px-5 pb-4">
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="mb-2 h-6" />)
          : rows.map((r) => (
              <div key={r.s} className="grid grid-cols-[110px_1fr_56px] items-center gap-3 py-1.5 text-sm">
                <span className="truncate text-muted">{SECTORS[r.s].label}</span>
                <span className="relative h-1.5 rounded-full bg-canvas" aria-label={formatPct(r.d)}>
                  <span className="absolute left-1/2 top-[-3px] h-3 w-px bg-line-strong" />
                  <span
                    className={`absolute top-0 h-1.5 rounded-full ${r.d >= 0 ? "bg-bull" : "bg-bear"}`}
                    style={r.d >= 0 ? { left: "50%", width: `${(r.d / max) * 50}%` } : { right: "50%", width: `${(-r.d / max) * 50}%` }}
                  />
                </span>
                <Change value={r.d} digits={1} className="text-right font-medium" />
              </div>
            ))}
      </div>
    </section>
  );
}

export function GainersLosers() {
  const { quotes, isLoading } = useMarket();
  const { openAsset } = useUI();
  const sorted = [...quotes].sort((a, b) => b.change1d - a.change1d);
  const Row = ({ q }: { q: AssetQuote }) => (
    <button onClick={() => openAsset(q.symbol)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-elevated/60">
      <AssetLogo symbol={q.symbol} size={32} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{q.name}</span>
        <span className="num block text-[11px] text-dim">{q.symbol}</span>
      </span>
      <Change value={q.change1d} digits={1} className="text-sm font-semibold" />
    </button>
  );
  return (
    <section className="panel">
      <SectionHeader icon={TrendingUp} tone="emerald" title="Lo que más sube" />
      <div className="px-3 pb-2">{isLoading ? <Skeleton className="m-2 h-32" /> : sorted.slice(0, 5).map((q) => <Row key={q.symbol} q={q} />)}</div>
      <SectionHeader icon={TrendingDown} tone="red" title="Lo que más baja" />
      <div className="px-3 pb-3">{isLoading ? <Skeleton className="m-2 h-32" /> : sorted.slice(-5).reverse().map((q) => <Row key={q.symbol} q={q} />)}</div>
    </section>
  );
}
