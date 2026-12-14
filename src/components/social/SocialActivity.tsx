"use client";
import { useState } from "react";
import { Activity, Plus } from "lucide-react";
import { useMarket, useTrades } from "@/hooks/queries";
import { useUser } from "@/components/providers/UserState";
import { useUI } from "@/components/providers/UIState";
import { Segmented } from "@/components/ui/Segmented";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";
import { TradeFeedCard } from "./TradeFeedCard";

export function SocialActivity({ className, limit = 40, compact = false }: { className?: string; limit?: number; compact?: boolean }) {
  const { following, hydrated } = useUser();
  const { openNewTrade } = useUI();
  const [scope, setScope] = useState<"following" | "all">("following");
  const { map } = useMarket();
  const useFollowing = scope === "following" && following.length > 0;
  const { data, isLoading } = useTrades({ usernames: useFollowing ? following : undefined, limit });
  return (
    <section className={cn("panel flex min-h-0 flex-col", className)}>
      <div className="panel-header">
        <div className="panel-title">
          <Activity className="h-3.5 w-3.5" /> Actividad de traders
        </div>
        <div className="flex items-center gap-2">
          <Segmented
            size="xs"
            value={scope}
            onChange={setScope}
            options={[
              { value: "following", label: "Siguiendo" },
              { value: "all", label: "Todos" },
            ]}
          />
          {!compact && (
            <button onClick={() => openNewTrade()} className="btn btn-primary h-7 px-2 text-[11px]">
              <Plus className="h-3.5 w-3.5" /> Publicar trade
            </button>
          )}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading || !hydrated ? (
          <SkeletonRows rows={5} />
        ) : !data?.length ? (
          <EmptyState icon={Activity} title="Sin actividad" body="Sigue a inversores del leaderboard para ver aquí sus operaciones en tiempo real." />
        ) : (
          data.map((t) => <TradeFeedCard key={t.id} t={t} quotes={map} />)
        )}
      </div>
    </section>
  );
}
