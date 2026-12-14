"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import { useMarket, useTrades } from "@/hooks/queries";
import { useUser } from "@/components/providers/UserState";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconChip } from "@/components/ui/IconChip";
import { cn } from "@/lib/utils";
import { TradeFeedCard, useTraderReturns } from "./TradeFeedCard";

/** "Trades de la comunidad": rejilla de tarjetas sociales. */
export function SocialActivity({ className, limit = 12, compact = false, defaultScope = "all", columns = 3 }: { className?: string; limit?: number; compact?: boolean; defaultScope?: "following" | "all"; columns?: 2 | 3 }) {
  const grid = cn("grid grid-cols-1 gap-5 md:grid-cols-2", columns === 3 && "xl:grid-cols-3");
  const { following, hydrated } = useUser();
  const [scope, setScope] = useState<"following" | "all">(defaultScope);
  const { map } = useMarket();
  const returns = useTraderReturns();
  const useFollowing = scope === "following" && following.length > 0;
  const { data, isLoading } = useTrades({ usernames: useFollowing ? following : undefined, limit });
  return (
    <section className={className}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <IconChip icon={Users} tone="violet" size={36} />
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Trades de la comunidad</h2>
            <p className="text-xs text-dim">Ideas con precio de entrada verificado · Carteras simuladas, sin dinero real</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5" role="tablist">
            {(
              [
                ["all", "Todos"],
                ["following", "A quienes sigo"],
              ] as const
            ).map(([v, label]) => (
              <button key={v} role="tab" aria-selected={scope === v} onClick={() => setScope(v)} className={cn("chip", scope === v && "chip-active")}>
                {label}
              </button>
            ))}
          </div>
          {compact && (
            <Link href="/social" className="btn btn-ghost">
              Ver todos <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
      {isLoading || !hydrated ? (
        <div className={grid}>
          {Array.from({ length: compact ? 3 : 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[300px] rounded-2xl" />
          ))}
        </div>
      ) : !data?.length ? (
        <div className="panel">
          <EmptyState icon={Users} title="Aún no hay movimientos" body="Sigue a inversores para ver aquí lo que compran y venden." />
        </div>
      ) : (
        <div className={grid}>
          {data.map((t) => (
            <TradeFeedCard key={t.id} t={t} quotes={map} traderReturn={returns[t.username]} />
          ))}
        </div>
      )}
    </section>
  );
}
