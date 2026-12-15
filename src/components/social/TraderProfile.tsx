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
import { StyleBadge } from "./TradeFeedCard";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { SectionHeader } from "@/components/ui/PageHeader";

/**
 * Rendimiento de un inversor (cartera simulada). Con `embedded` se usa dentro de la
 * pestaña "Trades" del perfil social y omite la cabecera.
 */
export function TraderProfile({ username, embedded = false }: { username: string; embedded?: boolean }) {
  const { data, isLoading, isError } = useTraderProfile(username);
  const { map } = useMarket();
  const { handle } = useUser();
  const { openNewTrade, openAsset } = useUI();
  const isMe = handle === username;

  if (isLoading)
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );

  if ((isError || !data) && embedded)
    return (
      <div className="panel">
        <EmptyState icon={Plus} title={isMe ? `@${username}` : "—"} body={isMe ? "Publica tu primera operación simulada: el precio de entrada lo verifica la plataforma." : "Todavía no ha publicado operaciones."}>
          {isMe && (
            <button className="btn btn-primary mt-2" onClick={() => openNewTrade()}>
              <Plus className="h-3.5 w-3.5" /> Publicar operación
            </button>
          )}
        </EmptyState>
      </div>
    );

  if (isError || !data)
    return (
      <div>
        <div className="panel">
          {isMe ? (
            <EmptyState icon={Plus} title={`Tu perfil @${username} aún está vacío`} body="Publica tu primera operación simulada: el precio de entrada lo verifica la plataforma.">
              <button className="btn btn-primary mt-2" onClick={() => openNewTrade()}>
                <Plus className="h-3.5 w-3.5" /> Publicar operación
              </button>
            </EmptyState>
          ) : (
            <EmptyState icon={UserX} title="No encontramos a este inversor" body={`No hay ningún perfil público llamado @${username}.`} />
          )}
        </div>
      </div>
    );

  const { trader, trades } = data;
  const s = trader.stats;
  const stats: [string, React.ReactNode, string][] = [
    ["Ganancia total", <Change key="t" value={s.totalReturn} className="text-2xl font-semibold" />, "Rentabilidad acumulada de su cartera simulada desde el inicio"],
    ["Últimos 30 días", <Change key="30" value={s.return30d} className="text-2xl font-semibold" />, "Rentabilidad del último mes"],
    ["Aciertos", <span key="w" className="num text-2xl font-semibold text-fg">{s.winRate.toFixed(0)}%</span>, "Porcentaje de operaciones que terminaron en ganancia"],
    ["Peor caída", <span key="d" className="num text-2xl font-semibold text-bear">{formatPct(s.maxDrawdown, 1)}</span>, "La mayor bajada desde un máximo hasta un mínimo (drawdown)"],
    ["Operaciones", <span key="o" className="num text-2xl font-semibold text-fg">{s.totalTrades} <span className="text-xs font-normal text-dim">({s.openPositions} abiertas)</span></span>, "Total publicadas; las abiertas se valoran a precio actual"],
  ];

  return (
    <div className="space-y-6">
      {!embedded && (
      <section className="panel flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        <Avatar name={trader.username} size={80} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{trader.displayName}</h1>
            <span className="text-sm text-dim">@{trader.username}</span>
            <StyleBadge style={trader.style} />
            <PortfolioTypeBadge type={trader.portfolioType} />
          </div>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">{trader.bio}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-dim">
            <span className="num">{trader.followers.toLocaleString("es-ES")} seguidores</span>
            <span className="flex items-center gap-1">
              <CalendarDays className="h-3 w-3" /> desde {formatDate(trader.joinedAt)}
            </span>
            {s.favoriteAssets.length > 0 && (
              <span className="flex items-center gap-1.5">
                Opera sobre todo
                {s.favoriteAssets.map((f) => (
                  <button key={f} onClick={() => openAsset(f)} className="rounded-full" title={f}>
                    <AssetLogo symbol={f} size={22} />
                  </button>
                ))}
              </span>
            )}
          </div>
        </div>
        {isMe ? (
          <button className="btn btn-primary" onClick={() => openNewTrade()}>
            <Plus className="h-4 w-4" /> Publicar operación
          </button>
        ) : (
          <FollowButton username={trader.username} className="h-10 px-4 text-sm" />
        )}
      </section>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {stats.map(([l, v, hint]) => (
          <div key={l} className="panel p-5" title={hint}>
            <p className="text-xs text-dim">{l}</p>
            <div className="mt-1.5">{v}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="panel xl:col-span-8">
          <SectionHeader title="Evolución de su cartera" subtitle="Cuánto valdrían 100 $ que hubieran seguido todas sus operaciones" />
          <div className="px-4 pb-4">
            <EquityCurve points={s.equityCurve} height={220} />
          </div>
        </section>
        <section className="panel xl:col-span-4">
          <SectionHeader title="¿En qué invierte ahora?" subtitle="Reparto de sus posiciones abiertas" />
          <div className="px-5 pb-5">
            <PortfolioChart allocation={s.allocation} />
          </div>
        </section>
      </div>

      <TradeHistory trades={trades} quotes={map} owner={trader.username} />
      <Disclaimer />
    </div>
  );
}
