"use client";
import type { AssetQuote } from "@/lib/types";
import { SECTORS } from "@/lib/assets";
import { formatCompact, formatMultiple, formatPrice } from "@/lib/format";
import { Change } from "@/components/ui/Price";
import { Sparkline } from "@/components/ui/Sparkline";
import { QualityBadge } from "@/components/ui/Badge";

export function AssetTooltip({ q, x, y, news }: { q: AssetQuote; x: number; y: number; news: number }) {
  const W = 260;
  const H = 210;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const left = x + 16 + W > vw ? x - W - 12 : x + 16;
  const top = Math.min(vh - H - 8, Math.max(8, y - 20));
  return (
    <div className="pointer-events-none fixed z-[60] w-[260px] rounded-lg border border-line-strong bg-elevated/95 p-3 shadow-2xl shadow-black/60 backdrop-blur" style={{ left, top }}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="num text-sm font-semibold">{q.symbol}</p>
          <p className="truncate text-xs text-muted">
            {q.name} · {SECTORS[q.sector].label}
          </p>
        </div>
        <QualityBadge quality={q.quality} source={q.source} />
      </div>
      <div className="mt-2 flex items-end justify-between">
        <span className="num text-lg font-semibold">{formatPrice(q.price, q.decimals)}</span>
        <Change value={q.change1d} arrow className="text-sm" />
      </div>
      <Sparkline data={q.spark} width={234} height={40} className="mt-2" />
      <div className="mt-2 grid grid-cols-3 gap-x-2 gap-y-1 text-[11px]">
        <Stat label="1W">
          <Change value={q.change1w} />
        </Stat>
        <Stat label="1M">
          <Change value={q.change1m} />
        </Stat>
        <Stat label="Noticias 24h">
          <span className="num text-fg">{news}</span>
        </Stat>
        <Stat label="Volumen">
          <span className="num text-fg">{q.volume ? formatCompact(q.volume) : "—"}</span>
        </Stat>
        <Stat label="Vol. rel.">
          <span className="num text-fg">{q.relVolume ? formatMultiple(q.relVolume) : "—"}</span>
        </Stat>
        <Stat label="Cap.">
          <span className="num text-fg">{q.sector === "macro" ? "—" : formatCompact(q.marketCap)}</span>
        </Stat>
      </div>
    </div>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] text-dim">{label}</p>
      {children}
    </div>
  );
}
