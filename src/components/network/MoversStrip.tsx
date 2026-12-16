"use client";
// Tira de «historias» al estilo Instagram con los activos que más se mueven hoy:
// logo en un círculo con anillo verde (sube) o rojo (baja). Un toque abre su ficha.
import { useMemo, useRef } from "react";
import { useMarket, useNewsCounts } from "@/hooks/queries";
import { useUI } from "@/components/providers/UIState";
import { useSession } from "@/components/providers/Session";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { moverScore } from "@/components/feed/TopMovers";
import { cn } from "@/lib/utils";

export function MoversStrip({ count = 14, className }: { count?: number; className?: string }) {
  const { quotes, isLoading } = useMarket();
  const mentions = useNewsCounts();
  const { openAsset } = useUI();
  const { t } = useSession();
  // Orden estable: la selección se recalcula como mucho cada 5 minutos, así los
  // círculos no cambian de sitio con cada actualización de precios.
  const picked = useRef<{ at: number; symbols: string[] }>({ at: 0, symbols: [] });
  const movers = useMemo(() => {
    const now = Date.now();
    if (quotes.length && (!picked.current.symbols.length || now - picked.current.at > 5 * 60_000)) {
      picked.current = {
        at: now,
        symbols: quotes
          .map((q) => ({ q, score: moverScore(q, mentions[q.symbol] ?? 0) }))
          .sort((a, b) => b.score - a.score)
          .slice(0, count)
          .map(({ q }) => q.symbol),
      };
    }
    const bySymbol = new Map(quotes.map((q) => [q.symbol, q]));
    return picked.current.symbols.map((s) => bySymbol.get(s)).filter((q): q is NonNullable<typeof q> => !!q);
  }, [quotes, mentions, count]);

  return (
    <section className={cn("border-b border-line", className)} aria-label={t("feed.movers")}>
      <div className="flex gap-3 overflow-x-auto px-4 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {isLoading && !movers.length
          ? Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="flex w-[66px] shrink-0 flex-col items-center gap-1.5">
                <span className="h-[62px] w-[62px] animate-pulse rounded-full bg-hover" />
                <span className="h-2.5 w-10 rounded bg-hover" />
              </span>
            ))
          : movers.map((q) => {
              const up = q.change1d >= 0;
              return (
                <button key={q.symbol} onClick={() => openAsset(q.symbol)} className="group flex w-[66px] shrink-0 flex-col items-center gap-1" title={q.name}>
                  <span className={cn("rounded-full p-[2.5px]", up ? "bg-gradient-to-tr from-bull-strong via-bull to-[#7CE3C9]" : "bg-gradient-to-tr from-bear-strong via-bear to-[#FFA3A9]")}>
                    <span className="block rounded-full bg-canvas p-[2.5px]">
                      <AssetLogo symbol={q.symbol} size={52} shape="full" className="transition-transform group-active:scale-95" />
                    </span>
                  </span>
                  <span className="max-w-full truncate text-xs font-medium text-fg">{q.symbol}</span>
                  <span className={cn("num -mt-1 text-[11px]", up ? "text-bull" : "text-bear")}>
                    {up ? "+" : ""}
                    {q.change1d.toFixed(1)}%
                  </span>
                </button>
              );
            })}
      </div>
    </section>
  );
}
