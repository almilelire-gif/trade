"use client";
import type { AssetQuote } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { assetStatus, QUALITY_HUMAN } from "@/lib/humanize";
import { Change } from "@/components/ui/Price";
import { Sparkline } from "@/components/ui/Sparkline";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { Tag } from "@/components/ui/Tag";

/** Tooltip mínimo: quién, cuánto y por qué importa. El detalle vive en la ficha. */
export function AssetTooltip({ q, x, y, news }: { q: AssetQuote; x: number; y: number; news: number }) {
  const W = 260;
  const H = 190;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const left = x + 16 + W > vw ? x - W - 12 : x + 16;
  const top = Math.min(vh - H - 8, Math.max(8, y - 20));
  const status = assetStatus(q, { mentions: news });
  return (
    <div className="pointer-events-none fixed z-[60] w-[260px] rounded-md border border-line-strong bg-elevated p-4 shadow-xl shadow-black/50" style={{ left, top }}>
      <div className="flex items-center gap-3">
        <AssetLogo symbol={q.symbol} size={36} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-strong">{q.name}</p>
          <p className="num text-xs text-dim">{q.symbol}</p>
        </div>
      </div>
      <div className="mt-3 flex items-end justify-between">
        <span className="num text-lg font-semibold text-strong">{formatPrice(q.price, q.decimals)}</span>
        <Change value={q.change1d} arrow className="text-sm font-medium" />
      </div>
      <Sparkline data={q.spark} width={226} height={34} className="mt-2" />
      <div className="mt-3 flex items-center justify-between gap-2">
        <Tag tone={status.tone}>{status.label}</Tag>
        <span className="text-[11px] text-dim" title={QUALITY_HUMAN[q.quality].hint}>
          {QUALITY_HUMAN[q.quality].label} · clic para más
        </span>
      </div>
    </div>
  );
}
