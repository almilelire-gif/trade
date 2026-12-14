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
import { PortfolioTypeBadge } from "@/components/ui/Disclaimer";
import { formatPct } from "@/lib/format";
import { cn } from "@/lib/utils";
import { STYLE_LABEL } from "./labels";
import { FollowButton } from "./FollowButton";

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
      <div className="panel-header h-auto min-h-10 flex-wrap gap-2 py-1.5">
        <div className="panel-title">
          <Trophy className="h-3.5 w-3.5 text-warn" /> Leaderboard
        </div>
        <Segmented
          size="xs"
          value={period}
          onChange={setPeriod}
          options={[
            { value: "7d", label: "7D" },
            { value: "30d", label: "30D" },
            { value: "total", label: "Total" },
          ]}
        />
      </div>
      {!compact && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
          {(["ALL", "DAY_TRADER", "SWING", "VALUE", "CRYPTO"] as const).map((s) => (
            <button key={s} onClick={() => setStyle(s)} className={cn("chip", style === s && "chip-active")}>
              {s === "ALL" ? "Todos" : STYLE_LABEL[s]}
            </button>
          ))}
          <label className="relative ml-auto w-full sm:w-44">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-dim" />
            <input value={asset} onChange={(e) => setAsset(e.target.value)} placeholder="Activo operado…" className="input h-7 pl-8 text-xs" />
          </label>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full min-w-[640px] text-xs">
          <thead className="sticky top-0 z-10 bg-surface text-[10px] uppercase tracking-wider text-dim">
            <tr className="border-b border-line">
              <th className="w-8 py-2 pl-3 text-left font-medium">#</th>
              <th className="py-2 text-left font-medium">Inversor</th>
              <th className="px-2 py-2 text-right font-medium">{period === "7d" ? "7D" : period === "30d" ? "30D" : "Total"}</th>
              {!compact && <th className="px-2 py-2 text-right font-medium">Total</th>}
              <th className="px-2 py-2 text-right font-medium">Win rate</th>
              <th className="px-2 py-2 text-right font-medium">Max DD</th>
              {!compact && <th className="px-2 py-2 text-left font-medium">Favoritos</th>}
              <th className="py-2 pr-3" />
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: limit ?? 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-line/60">
                    <td colSpan={8} className="px-3 py-2.5">
                      <Skeleton className="h-6 w-full" />
                    </td>
                  </tr>
                ))
              : rows.map((t, i) => (
                  <tr key={t.username} className="group border-b border-line/60 transition-colors hover:bg-elevated/50">
                    <td className="num py-2.5 pl-3 text-dim">{i + 1}</td>
                    <td className="py-2">
                      <Link href={`/trader/${t.username}`} className="flex items-center gap-2.5">
                        <Avatar name={t.displayName} color={t.avatarColor} size={28} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-fg group-hover:underline">{t.displayName}</span>
                          <span className="flex items-center gap-1.5 text-[10px] text-dim">
                            @{t.username} · {STYLE_LABEL[t.style]}
                            {!compact && <PortfolioTypeBadge type={t.portfolioType} />}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-2 text-right">
                      <Change value={periodValue(t, period)} className="font-semibold" />
                    </td>
                    {!compact && (
                      <td className="px-2 text-right">
                        <Change value={t.stats.totalReturn} />
                      </td>
                    )}
                    <td className="num px-2 text-right text-fg">{t.stats.winRate.toFixed(0)}%</td>
                    <td className="num px-2 text-right text-bear">{formatPct(t.stats.maxDrawdown, 1)}</td>
                    {!compact && <td className="num px-2 text-muted">{t.stats.favoriteAssets.slice(0, 3).join(" · ")}</td>}
                    <td className="py-2 pr-3 text-right">
                      <FollowButton username={t.username} />
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
        {!isLoading && !rows.length && <p className="p-8 text-center text-xs text-dim">Ningún inversor coincide con los filtros.</p>}
      </div>
    </section>
  );
}
