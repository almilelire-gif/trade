"use client";
import { useMarket } from "@/hooks/queries";
import { TICKER_TAPE } from "@/lib/assets";
import { useUI } from "@/components/providers/UIState";
import { FlashPrice, Change } from "@/components/ui/Price";
import { Skeleton } from "@/components/ui/Skeleton";

export function TickerTape() {
  const { map, isLoading } = useMarket();
  const { openAsset } = useUI();
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [mask-image:linear-gradient(90deg,#000_92%,transparent)] [scrollbar-width:none]">
      {TICKER_TAPE.map((sym) => {
        const q = map[sym];
        if (isLoading || !q)
          return (
            <div key={sym} className="flex h-8 shrink-0 items-center gap-2 px-2">
              <Skeleton className="h-3 w-10" />
              <Skeleton className="h-3 w-14" />
            </div>
          );
        return (
          <button
            key={sym}
            onClick={() => openAsset(sym)}
            className="flex h-8 shrink-0 items-center gap-2 rounded-md px-2 text-xs transition-colors hover:bg-elevated"
            title={`${q.name} · ${q.source}`}
          >
            <span className="font-medium text-muted">{q.name.length > 9 ? sym : q.name}</span>
            <FlashPrice value={q.price} decimals={q.decimals} className="text-fg" />
            <Change value={q.change1d} className="text-[11px]" />
          </button>
        );
      })}
    </div>
  );
}
