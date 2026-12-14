"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Trophy, Search } from "lucide-react";
import { useLeaderboard } from "@/hooks/queries";
import type { TraderStyle, TraderSummary } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { Change } from "@/components/ui/Price";
import { Segmented } from "@/components/ui/Segmented";
import { Skeleton } from "@/components/ui/Skeleton";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { SectionHeader } from "@/components/ui/PageHeader";
import { cn } from "@/lib/utils";
import { STYLE_LABEL } from "./labels";
import { FollowButton } from "./FollowButton";
import { StyleBadge } from "./TradeFeedCard";

type Period = "7d" | "30d" | "total";

const periodValue = (t: TraderSummary, p: Period) => (p === "7d" ? t.stats.return7d : p === "30d" ? t.stats.return30d : t.stats.totalReturn);

export function TraderLeaderboard({ limit, compact = false }: { limit?: number; compact?: boolean }) {
  const { data, isLoading } = useLeaderboard();
  const [period, setPeriod] = useState<Period>("30d");
  const [style, setStyle] = useState<TraderStyle | "ALL">("ALL");
  const [asset, setAsset] = useState("");

  const rows = useMemo(() => {
    const a = asset.trim().toUpperCase().replace(/^\$/, "");
    return (data ?? [])
      .filter((t) => style === "ALL" || t.style === style)
      .filter((t) => !a || t.stats.favoriteAssets.includes(a) || t.stats.allocation.some((x) => x.symbol === a))
      .sort((x, y) => periodValue(y, period) - periodValue(x, period))
      .slice(0, limit ?? 100);
  }, [data, period, style, asset, limit]);

  return (
    <section className="panel flex min-h-0 flex-col">
      <SectionHeader
        icon={Trophy}
        tone="amber"
        title="Mejores inversores"
        subtitle="Ranking por rentabilidad de su cartera simulada"
        right={
          <Segmented
            value={period}
            onChange={setPeriod}
            options={[
              { value: "7d", label: "7 días" },
              { value: "30d", label: "30 días" },
              { value: "total", label: "Total" },
            ]}
          />
        }
      />
      {!compact && (
        <div className="flex flex-wrap items-center gap-2 px-5 pb-3">
          {(["ALL", "DAY_TRADER", "SWING", "VALUE", "CRYPTO"] as const).map((s) => (
            <button key={s} onClick={() => setStyle(s)} className={cn("chip", style === s && "chip-active")}>
              {s === "ALL" ? "Todos" : STYLE_LABEL[s]}
            </button>
          ))}
          <label className="relative ml-auto w-full sm:w-48">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-dim" />
            <input value={asset} onChange={(e) => setAsset(e.target.value)} placeholder="¿Quién opera…? (ej. NVDA)" className="input h-9 pl-9 text-xs" />
          </label>
        </div>
      )}
      <ol className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-3">
        {isLoading
          ? Array.from({ length: limit ?? 6 }).map((_, i) => (
              <li key={i} className="px-2 py-2">
                <Skeleton className="h-12 w-full rounded-xl" />
              </li>
            ))
          : rows.map((t, i) => (
              <li key={t.username} className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-elevated/50">
                <span className={cn("num w-6 shrink-0 text-center text-sm font-semibold", i < 3 ? "text-amber-400" : "text-dim")}>{i + 1}</span>
                <Link href={`/trader/${t.username}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar name={t.username} color={t.avatarColor} size={40} />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-fg group-hover:underline">{t.displayName}</span>
                      <span className="hidden sm:inline-flex">
                        <StyleBadge style={t.style} />
                      </span>
                    </span>
                    <span className="mt-1 flex items-center gap-1" title="Activos que más opera">
                      {t.stats.favoriteAssets.slice(0, 3).map((sym) => (
                        <AssetLogo key={sym} symbol={sym} size={18} />
                      ))}
                    </span>
                  </span>
                </Link>
                <Change value={periodValue(t, period)} digits={1} className="shrink-0 text-base font-semibold" />
                <FollowButton username={t.username} />
              </li>
            ))}
        {!isLoading && !rows.length && <li className="p-8 text-center text-sm text-dim">Ningún inversor coincide con los filtros.</li>}
      </ol>
    </section>
  );
}
