"use client";
import { useUI } from "@/components/providers/UIState";
import type { AssetQuote } from "@/lib/types";
import { formatPct } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Pill clicable de ticker con variación en vivo; abre la ficha del activo. */
export function TickerPill({ symbol, quote, className }: { symbol: string; quote?: AssetQuote; className?: string }) {
  const { openAsset } = useUI();
  const ch = quote?.change1d;
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        openAsset(symbol);
      }}
      className={cn(
        "num inline-flex h-6 items-center gap-1.5 rounded border border-line bg-canvas px-1.5 text-[11px] font-medium text-fg transition-colors hover:border-brand/50 hover:bg-brand/10",
        className,
      )}
    >
      <span>{symbol}</span>
      {ch != null && <span className={ch > 0 ? "text-bull" : ch < 0 ? "text-bear" : "text-muted"}>{formatPct(ch, 1)}</span>}
    </button>
  );
}
