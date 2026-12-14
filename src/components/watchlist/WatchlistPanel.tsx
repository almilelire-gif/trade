"use client";
import { useState } from "react";
import { Plus, Star, X } from "lucide-react";
import { useMarket } from "@/hooks/queries";
import { useUser } from "@/components/providers/UserState";
import { useUI } from "@/components/providers/UIState";
import { ASSETS, ASSET_MAP } from "@/lib/assets";
import { FlashPrice, Change } from "@/components/ui/Price";
import { Sparkline } from "@/components/ui/Sparkline";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { QualityBadge } from "@/components/ui/Badge";
import { formatCompact } from "@/lib/format";
import { cn } from "@/lib/utils";

export function WatchlistPanel({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { watchlist, toggleWatch, hydrated } = useUser();
  const { map, isLoading } = useMarket();
  const { openAsset, drawerSymbol } = useUI();
  const [adding, setAdding] = useState("");

  const add = () => {
    const sym = adding.trim().toUpperCase().replace(/^\$/, "");
    const match = ASSET_MAP[sym] ?? ASSETS.find((a) => a.name.toLowerCase() === adding.trim().toLowerCase());
    if (match && !watchlist.includes(match.symbol)) toggleWatch(match.symbol);
    setAdding("");
  };

  return (
    <section className={cn("panel flex min-h-0 flex-col", className)}>
      <div className="panel-header">
        <div className="panel-title">
          <Star className="h-3.5 w-3.5 text-warn" /> Mi Watchlist
        </div>
        <span className="num text-[11px] text-dim">{watchlist.length} activos</span>
      </div>
      {!compact && (
        <div className="flex gap-2 border-b border-line p-2">
          <input list="wl-assets" value={adding} onChange={(e) => setAdding(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Añadir ticker (ej. AMD, SOL)…" className="input h-8 text-xs" />
          <datalist id="wl-assets">
            {ASSETS.filter((a) => !watchlist.includes(a.symbol)).map((a) => (
              <option key={a.symbol} value={a.symbol}>
                {a.name}
              </option>
            ))}
          </datalist>
          <button onClick={add} className="btn h-8 px-2" aria-label="Añadir">
            <Plus className="h-4 w-4" />
          </button>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {!hydrated || isLoading ? (
          <div className="space-y-2 p-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        ) : !watchlist.length ? (
          <EmptyState icon={Star} title="Watchlist vacía" body="Pulsa la estrella en la ficha de cualquier activo para seguirlo." />
        ) : (
          <table className="w-full text-xs">
            <tbody>
              {watchlist.map((sym) => {
                const q = map[sym];
                if (!q) return null;
                return (
                  <tr key={sym} onClick={() => openAsset(sym)} className={cn("group cursor-pointer border-b border-line/60 hover:bg-elevated/50", drawerSymbol === sym && "bg-elevated/60")}>
                    <td className="py-2 pl-3">
                      <p className="num font-semibold text-fg">{sym}</p>
                      <p className="max-w-[110px] truncate text-[10px] text-dim">{q.name}</p>
                    </td>
                    {!compact && (
                      <td className="hidden px-2 sm:table-cell">
                        <QualityBadge quality={q.quality} source={q.source} />
                      </td>
                    )}
                    <td className="px-1">
                      <Sparkline data={q.spark} width={compact ? 56 : 80} height={22} />
                    </td>
                    <td className="px-2 text-right">
                      <FlashPrice value={q.price} decimals={q.decimals} className="text-fg" />
                    </td>
                    <td className="w-16 px-2 text-right">
                      <Change value={q.change1d} className="font-medium" />
                    </td>
                    {!compact && (
                      <>
                        <td className="hidden px-2 text-right md:table-cell">
                          <Change value={q.change1w} />
                        </td>
                        <td className="num hidden px-2 text-right text-muted lg:table-cell">{q.volume ? formatCompact(q.volume) : "—"}</td>
                      </>
                    )}
                    <td className="w-8 pr-2 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWatch(sym);
                        }}
                        className="rounded p-1 text-dim opacity-0 hover:bg-canvas hover:text-fg group-hover:opacity-100"
                        aria-label={`Quitar ${sym}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
