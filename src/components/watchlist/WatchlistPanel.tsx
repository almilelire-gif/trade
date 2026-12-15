"use client";
import { useState } from "react";
import { Heart, Plus, X } from "lucide-react";
import { useMarket, useNewsCounts, useFeed } from "@/hooks/queries";
import { useUser } from "@/components/providers/UserState";
import { useUI } from "@/components/providers/UIState";
import { ASSETS, ASSET_MAP } from "@/lib/assets";
import { assetStatus } from "@/lib/humanize";
import { catalystFor } from "@/components/feed/TopMovers";
import { FlashPrice, Change } from "@/components/ui/Price";
import { Sparkline } from "@/components/ui/Sparkline";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { SectionHeader } from "@/components/ui/PageHeader";
import { Tag } from "@/components/ui/Tag";
import { cn } from "@/lib/utils";

export function WatchlistPanel({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { watchlist, toggleWatch, hydrated } = useUser();
  const { map, isLoading } = useMarket();
  const mentions = useNewsCounts();
  const { data: feed } = useFeed();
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
      <SectionHeader icon={Heart} tone="pink" title="Mis favoritos" subtitle={`${watchlist.length} activos · pulsa uno para ver sus detalles`} />
      {!compact && (
        <div className="flex gap-2 px-5 pb-3">
          <input list="wl-assets" value={adding} onChange={(e) => setAdding(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Añadir empresa o cripto (ej. AMD, Solana)…" className="input" />
          <datalist id="wl-assets">
            {ASSETS.filter((a) => !watchlist.includes(a.symbol)).map((a) => (
              <option key={a.symbol} value={a.symbol}>
                {a.name}
              </option>
            ))}
          </datalist>
          <button onClick={add} className="btn h-10 w-10 shrink-0 px-0" aria-label="Añadir a favoritos">
            <Plus className="h-4 w-4" />
          </button>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {!hydrated || isLoading ? (
          <div className="space-y-2 p-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : !watchlist.length ? (
          <EmptyState icon={Heart} title="Aún no tienes favoritos" body="Pulsa el corazón en la ficha de cualquier activo para seguirlo aquí." />
        ) : (
          <ul className="space-y-1">
            {watchlist.map((sym) => {
              const q = map[sym];
              if (!q) return null;
              const why = catalystFor(sym, feed?.items ?? []);
              const status = assetStatus(q, { mentions: mentions[sym], keyNews: why?.impact === "high" });
              return (
                <li
                  key={sym}
                  onClick={() => openAsset(sym)}
                  className={cn("group flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-hover", drawerSymbol === sym && "bg-elevated/60")}
                >
                  <AssetLogo symbol={sym} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{q.name}</span>
                    <span className="num text-[11px] text-dim">{sym}</span>
                  </span>
                  {!compact && <Tag tone={status.tone} className="hidden sm:inline-flex">{status.label}</Tag>}
                  {!compact && <Sparkline data={q.spark} width={72} height={24} className="hidden md:block" />}
                  <span className="w-24 text-right">
                    <FlashPrice value={q.price} decimals={q.decimals} symbol={q.symbol} className="block text-sm text-fg" />
                    <Change value={q.change1d} digits={1} className="text-xs font-medium" />
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWatch(sym);
                    }}
                    className="rounded-lg p-1.5 text-dim opacity-0 transition-opacity hover:bg-canvas hover:text-fg focus:opacity-100 group-hover:opacity-100"
                    aria-label={`Quitar ${q.name} de favoritos`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
