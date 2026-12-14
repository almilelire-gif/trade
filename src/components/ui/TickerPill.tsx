"use client";
import { useUI } from "@/components/providers/UIState";
import type { AssetQuote } from "@/lib/types";
import { formatPct } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AssetLogo } from "./AssetLogo";

/** Pastilla clicable de activo (logo + ticker + variación); abre la ficha. */
export function TickerPill({ symbol, quote, className }: { symbol: string; quote?: AssetQuote; className?: string }) {
  const { openAsset } = useUI();
  const ch = quote?.change1d;
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        openAsset(symbol);
      }}
      title={quote?.name ?? symbol}
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-[3px] bg-hover pl-1 pr-2 text-[11px] text-soft transition-colors hover:bg-[#2A3040] hover:text-strong",
        className,
      )}
    >
      <AssetLogo symbol={symbol} size={16} />
      <span className="num">{symbol}</span>
      {ch != null && <span className={cn("num", ch > 0 ? "text-bull" : ch < 0 ? "text-bear" : "text-muted")}>{formatPct(ch, 1)}</span>}
    </button>
  );
}
