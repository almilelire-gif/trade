"use client";
import { useMemo } from "react";
import { Hash, Gauge } from "lucide-react";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { SectionHeader } from "@/components/ui/PageHeader";
import { useFeed, useMarket } from "@/hooks/queries";
import { useUI } from "@/components/providers/UIState";
import { Change } from "@/components/ui/Price";
import { Skeleton } from "@/components/ui/Skeleton";

/** Tickers más mencionados (24h) con desglose de sentimiento. */
export function TrendingTickers() {
  const { data, isLoading } = useFeed();
  const { map } = useMarket();
  const { openAsset } = useUI();
  const rows = useMemo(() => {
    const acc: Record<string, { n: number; bull: number; bear: number }> = {};
    const cutoff = Date.now() - 86_400_000;
    for (const it of data?.items ?? []) {
      if (new Date(it.publishedAt).getTime() < cutoff) continue;
      for (const t of it.tickers) {
        const r = (acc[t] ??= { n: 0, bull: 0, bear: 0 });
        r.n++;
        if (it.sentiment === "bullish") r.bull++;
        if (it.sentiment === "bearish") r.bear++;
      }
    }
    return Object.entries(acc)
      .sort((a, b) => b[1].n - a[1].n)
      .slice(0, 10);
  }, [data]);
  const max = Math.max(1, ...rows.map(([, r]) => r.n));
  return (
    <section className="panel">
      <SectionHeader icon={Hash} tone="blue" title="Lo más comentado" subtitle="Menciones en las últimas 24 h · verde positivas, rojo negativas" />
      <div className="px-3 pb-3">
        {isLoading ? (
          <Skeleton className="h-40" />
        ) : !rows.length ? (
          <p className="p-4 text-center text-xs text-dim">Aún no hay menciones.</p>
        ) : (
          rows.map(([sym, r]) => {
            const neutral = r.n - r.bull - r.bear;
            return (
              <button key={sym} onClick={() => openAsset(sym)} className="grid w-full grid-cols-[24px_56px_1fr_24px_52px] items-center gap-2 rounded-lg px-2 py-2 text-xs hover:bg-elevated/50">
                <AssetLogo symbol={sym} size={22} />
                <span className="num text-left font-semibold">{sym}</span>
                <span className="flex h-1.5 gap-[2px] overflow-hidden rounded-full" style={{ width: `${(r.n / max) * 100}%` }}>
                  {r.bull > 0 && <span className="h-full rounded-sm bg-bull" style={{ flex: r.bull }} />}
                  {neutral > 0 && <span className="h-full rounded-sm bg-line-strong" style={{ flex: neutral }} />}
                  {r.bear > 0 && <span className="h-full rounded-sm bg-bear" style={{ flex: r.bear }} />}
                </span>
                <span className="num text-right text-muted">{r.n}</span>
                {map[sym] ? <Change value={map[sym].change1d} className="text-right" /> : <span />}
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}

export function SentimentGauge() {
  const { data } = useFeed();
  const s = useMemo(() => {
    const cutoff = Date.now() - 6 * 3600_000;
    const items = (data?.items ?? []).filter((i) => new Date(i.publishedAt).getTime() > cutoff);
    const bull = items.filter((i) => i.sentiment === "bullish").length;
    const bear = items.filter((i) => i.sentiment === "bearish").length;
    const high = items.filter((i) => i.impact === "high").length;
    const total = items.length || 1;
    return { bull, bear, high, total: items.length, index: Math.round(((bull - bear) / total) * 100) };
  }, [data]);
  const label = s.index > 15 ? "Optimismo" : s.index < -15 ? "Pesimismo" : "Ánimo neutral";
  return (
    <section className="panel">
      <SectionHeader icon={Gauge} tone="emerald" title="Ánimo del mercado" subtitle="Tono de las noticias de las últimas 6 horas" />
      <div className="px-5 pb-5">
      <div className="flex items-end justify-between">
        <span className={`num text-3xl font-semibold ${s.index > 15 ? "text-bull" : s.index < -15 ? "text-bear" : "text-fg"}`}>
          {s.index > 0 ? "+" : ""}
          {s.index}
        </span>
        <span className="text-sm font-medium text-muted">{label}</span>
      </div>
      <div className="mt-3 flex h-2 gap-[2px] overflow-hidden rounded-full">
        <span className="bg-bull" style={{ flex: s.bull || 0.001 }} />
        <span className="bg-line-strong" style={{ flex: Math.max(0.001, s.total - s.bull - s.bear) }} />
        <span className="bg-bear" style={{ flex: s.bear || 0.001 }} />
      </div>
      <div className="num mt-2 flex justify-between text-[11px] text-dim">
        <span>{s.bull} positivas</span>
        <span>{s.high} clave</span>
        <span>{s.bear} negativas</span>
      </div>
      </div>
    </section>
  );
}
