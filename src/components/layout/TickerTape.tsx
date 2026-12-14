"use client";
import { useMarket } from "@/hooks/queries";
import { TICKER_TAPE } from "@/lib/assets";
import { useUI } from "@/components/providers/UIState";
import { FlashPrice, Change } from "@/components/ui/Price";
import { Skeleton } from "@/components/ui/Skeleton";
import { AssetLogo } from "@/components/ui/AssetLogo";

/** Cinta discreta con los indicadores clave (índices, cripto, oro, divisa…). */
export function TickerTape() {
  const { map, isLoading } = useMarket();
  const { openAsset } = useUI();
  return (
    <div className="border-b border-line/60 bg-surface/40">
      <div className="mx-auto flex max-w-[1600px] items-center gap-1 overflow-x-auto px-3 py-1.5 [mask-image:linear-gradient(90deg,#000_94%,transparent)] [scrollbar-width:none] md:px-6">
        {TICKER_TAPE.map((sym) => {
          const q = map[sym];
          if (isLoading || !q)
            return (
              <div key={sym} className="flex h-8 shrink-0 items-center gap-2 px-2">
                <Skeleton className="h-5 w-5 rounded-full" />
                <Skeleton className="h-3 w-20" />
              </div>
            );
          return (
            <button
              key={sym}
              onClick={() => openAsset(sym)}
              className="flex h-8 shrink-0 items-center gap-2 rounded-lg px-2.5 text-xs transition-colors hover:bg-elevated"
              title={`${q.name} · ver detalle`}
            >
              <AssetLogo symbol={sym} size={18} />
              <span className="font-medium text-muted">{q.name}</span>
              <FlashPrice value={q.price} decimals={q.decimals} className="text-fg" />
              <Change value={q.change1d} className="text-[11px]" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
