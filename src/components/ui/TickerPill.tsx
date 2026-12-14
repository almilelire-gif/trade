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
        "inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-canvas pl-1 pr-2.5 text-xs font-medium text-fg transition-colors hover:border-line-strong hover:bg-elevated",
        className,
      )}
    >
      <AssetLogo symbol={symbol} size={20} />
      <span className="num">{symbol}</span>
      {ch != null && <span className={cn("num", ch > 0 ? "text-bull" : ch < 0 ? "text-bear" : "text-muted")}>{formatPct(ch, 1)}</span>}
    </button>
  );
}
