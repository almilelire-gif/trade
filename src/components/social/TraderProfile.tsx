"use client";
import { CalendarDays, Plus, UserX } from "lucide-react";
import { useMarket, useTraderProfile } from "@/hooks/queries";
import { useUser } from "@/components/providers/UserState";
import { useUI } from "@/components/providers/UIState";
import { Avatar } from "@/components/ui/Avatar";
import { Change } from "@/components/ui/Price";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Disclaimer, PortfolioTypeBadge } from "@/components/ui/Disclaimer";
import { formatDate, formatPct } from "@/lib/format";
import { EquityCurve } from "./EquityCurve";
import { PortfolioChart } from "./PortfolioChart";
import { TradeHistory } from "./TradeHistory";
import { FollowButton } from "./FollowButton";
import { STYLE_LABEL } from "./labels";

export function TraderProfile({ username }: { username: string }) {
  const { data, isLoading, isError } = useTraderProfile(username);
  const { map } = useMarket();
  const { handle } = useUser();
  const { openNewTrade, openAsset } = useUI();
  const isMe = handle === username;

  if (isLoading)
    return (
      <div className="space-y-3 p-3">
        <Skeleton className="h-28 w-full" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );

  if (isError || !data)
    return (
      <div className="p-3">
        <div className="panel">
          {isMe ? (
            <EmptyState icon={Plus} title={`Tu perfil @${username} aún está vacío`} body="Publica tu primera operación simulada: el precio de entrada lo verifica la plataforma.">
              <button className="btn btn-primary mt-2" onClick={() => openNewTrade()}>
                <Plus className="h-3.5 w-3.5" /> Publicar trade
              </button>
            </EmptyState>
          ) : (
            <EmptyState icon={UserX} title="Inversor no encontrado" body={`No existe ningún perfil público @${username}.`} />
          )}
        </div>
      </div>
    );

  const { trader, trades } = data;
  const s = trader.stats;
  const stats: [string, React.ReactNode][] = [
    ["Rentabilidad acumulada", <Change key="t" value={s.totalReturn} className="text-xl font-semibold" />],
    ["7 días", <Change key="7" value={s.return7d} className="text-xl font-semibold" />],
    ["30 días", <Change key="30" value={s.return30d} className="text-xl font-semibold" />],
    ["Win rate", <span key="w" className="num text-xl font-semibold text-fg">{s.winRate.toFixed(0)}%</span>],
    ["Drawdown máx.", <span key="d" className="num text-xl font-semibold text-bear">{formatPct(s.maxDrawdown, 1)}</span>],
    ["Operaciones", <span key="o" className="num text-xl font-semibold text-fg">{s.totalTrades} <span className="text-xs font-normal text-dim">({s.openPositions} abiertas)</span></span>],
  ];

  return (
    <div className="space-y-3 p-2 md:p-3">
      <section className="panel flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
        <Avatar name={trader.displayName} color={trader.avatarColor} size={56} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight">{trader.displayName}</h1>
            <span className="text-sm text-dim">@{trader.username}</span>
            <PortfolioTypeBadge type={trader.portfolioType} />
          </div>
          <p className="mt-1 text-sm text-muted">{trader.bio}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-dim">
            <span>{STYLE_LABEL[trader.style]}</span>
            <span className="num">{trader.followers.toLocaleString("es-ES")} seguidores</span>
            <span className="flex items-center gap-1">
              <CalendarDays className="h-3 w-3" /> desde {formatDate(trader.joinedAt)}
            </span>
            {s.favoriteAssets.length > 0 && (
              <span className="flex items-center gap-1">
                Favoritos:
                {s.favoriteAssets.map((f) => (
                  <button key={f} onClick={() => openAsset(f)} className="num rounded border border-line px-1 text-muted hover:text-fg">
                    {f}
                  </button>
                ))}
              </span>
            )}
          </div>
        </div>
        {isMe ? (
          <button className="btn btn-primary" onClick={() => openNewTrade()}>
            <Plus className="h-3.5 w-3.5" /> Publicar trade
          </button>
        ) : (
          <FollowButton username={trader.username} className="h-8 px-3 text-xs" />
        )}
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {stats.map(([l, v]) => (
          <div key={l} className="panel p-3">
            <p className="text-[11px] text-dim">{l}</p>
            <div className="mt-1">{v}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <section className="panel xl:col-span-8">
          <div className="panel-header">
            <p className="panel-title">Curva de rendimiento (base 100)</p>
            <span className="text-[10px] text-dim">compuesta por % asignado · abiertas valoradas a mercado</span>
          </div>
          <div className="p-3">
            <EquityCurve points={s.equityCurve} height={220} />
          </div>
        </section>
        <section className="panel xl:col-span-4">
          <div className="panel-header">
            <p className="panel-title">Distribución actual</p>
          </div>
          <div className="p-4">
            <PortfolioChart allocation={s.allocation} />
          </div>
        </section>
      </div>

      <TradeHistory trades={trades} quotes={map} owner={trader.username} />
      <Disclaimer />
    </div>
  );
}
