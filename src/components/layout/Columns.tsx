"use client";
// Maquetación de red social: columna central (feed, perfil, publicación…) con
// cabecera fija y una columna derecha con el mercado, la última hora y a quién seguir.
import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search } from "lucide-react";
import { useFeed, useLeaderboard, useMarket } from "@/hooks/queries";
import { useSession } from "@/components/providers/Session";
import { useUI } from "@/components/providers/UIState";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { Avatar } from "@/components/ui/Avatar";
import { Change, FlashPrice } from "@/components/ui/Price";
import { Skeleton } from "@/components/ui/Skeleton";
import { SourceIcon, sourceName } from "@/components/ui/SourceIcon";
import { Sparkline } from "@/components/ui/Sparkline";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { FollowButton } from "@/components/social/FollowButton";
import { cn } from "@/lib/utils";
import type { TKey } from "@/lib/i18n";
import { LiveStatus } from "./LiveStatus";

/** Columna central + columna derecha (esta se oculta en móvil). */
export function FeedColumns({ children, rail = <RightRail />, wide = false }: { children: React.ReactNode; rail?: React.ReactNode | null; wide?: boolean }) {
  return (
    <div className="flex justify-center gap-6 xl:gap-8">
      <div className={cn("min-h-[calc(100dvh-56px)] w-full min-w-0 border-line sm:border-x lg:min-h-dvh", wide ? "max-w-[760px]" : "max-w-[620px]")}>{children}</div>
      {rail && <div className="hidden w-[320px] shrink-0 lg:block xl:w-[350px]">{rail}</div>}
    </div>
  );
}

/** Cabecera fija de la columna central (título, volver y pestañas). */
export function ColumnHeader({
  title,
  subtitle,
  back = false,
  right,
  tabs,
  className,
  mobileTitle = true,
}: {
  /** false: el título solo se ve en escritorio (en móvil ya está el logo arriba). */
  mobileTitle?: boolean;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  back?: boolean;
  right?: React.ReactNode;
  tabs?: { value: string; label: React.ReactNode; active: boolean; onClick(): void }[];
  className?: string;
}) {
  const router = useRouter();
  const { t } = useSession();
  return (
    <div className={cn("sticky-col-header sticky z-30 border-b border-line bg-canvas/85 backdrop-blur-md", className)}>
      {title && (
        <div className={cn("min-h-[53px] items-center gap-4 px-4", mobileTitle ? "flex" : "hidden lg:flex")}>
          {back && (
            <button onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))} className="-ml-2 flex h-9 w-9 items-center justify-center rounded-full text-strong hover:bg-hover" aria-label={t("common.back")}>
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <div className="min-w-0 flex-1 py-2">
            <h1 className="truncate text-[19px] font-bold leading-tight text-strong">{title}</h1>
            {subtitle && <p className="truncate text-[13px] text-dim">{subtitle}</p>}
          </div>
          {right}
        </div>
      )}
      {tabs && (
        <div className="flex" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              role="tab"
              aria-selected={tab.active}
              onClick={tab.onClick}
              className={cn("relative h-[52px] flex-1 whitespace-nowrap px-3 text-[15px] transition-colors hover:bg-hover/70", tab.active ? "font-semibold text-strong" : "font-medium text-dim")}
            >
              {tab.label}
              {tab.active && <span className="absolute bottom-0 left-1/2 h-1 w-14 -translate-x-1/2 rounded-full bg-brand" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Página ancha (mapa de mercado, noticias, favoritos…): misma cabecera, más espacio. */
export function WidePage({ title, subtitle, right, children }: { title: React.ReactNode; subtitle?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[1320px] px-3 pb-8 sm:px-5 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 pb-5 pt-5 lg:pt-7">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-strong">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-dim">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

function RailCard({ title, href, linkLabel, children }: { title: string; href?: string; linkLabel?: string; children: React.ReactNode }) {
  return (
    <section className="shrink-0 overflow-hidden rounded-2xl border border-line bg-surface">
      <h2 className="px-4 pb-1 pt-3.5 text-[17px] font-bold text-strong">{title}</h2>
      {children}
      {href && (
        <Link href={href} className="block px-4 py-3 text-sm text-brand-text transition-colors hover:bg-hover">
          {linkLabel}
        </Link>
      )}
    </section>
  );
}

const RAIL_SYMBOLS = ["SPX", "NDX", "BTC", "ETH", "NVDA", "GOLD"];

function MarketNow() {
  const { t } = useSession();
  const { map, isLoading } = useMarket();
  const { openAsset } = useUI();
  const rows = RAIL_SYMBOLS.map((s) => map[s]).filter(Boolean);
  return (
    <RailCard title={t("feed.marketNow")} href="/heatmap" linkLabel={t("feed.seeMarket")}>
      <ul className="pb-1">
        {isLoading && !rows.length
          ? Array.from({ length: 5 }).map((_, i) => (
              <li key={i} className="px-4 py-2.5">
                <Skeleton className="h-8 w-full" />
              </li>
            ))
          : rows.map((q) => (
              <li key={q.symbol}>
                <button onClick={() => openAsset(q.symbol)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-hover">
                  <AssetLogo symbol={q.symbol} size={32} shape="full" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-strong">{q.name}</span>
                    <span className="block text-xs text-dim">{q.symbol}</span>
                  </span>
                  <Sparkline data={q.spark} width={56} height={22} positive={q.change1d >= 0} fill={false} className="shrink-0" />
                  <span className="w-[84px] shrink-0 text-right">
                    <FlashPrice value={q.price} symbol={q.symbol} className="block text-[13px] text-strong" />
                    <Change value={q.change1d} digits={2} className="block text-xs" />
                  </span>
                </button>
              </li>
            ))}
      </ul>
    </RailCard>
  );
}

function Breaking() {
  const { t } = useSession();
  const { data } = useFeed();
  const items = useMemo(() => {
    const list = (data?.items ?? []).filter((i) => i.sourceType !== "community");
    const high = list.filter((i) => i.impact === "high");
    return [...high, ...list.filter((i) => i.impact !== "high")].slice(0, 4);
  }, [data]);
  if (!items.length) return null;
  return (
    <RailCard title={t("feed.breaking")} href="/feed" linkLabel={t("feed.seeNews")}>
      <ul>
        {items.map((i) => (
          <li key={i.id}>
            <a href={i.url} target="_blank" rel="noopener noreferrer" className="block px-4 py-2.5 transition-colors hover:bg-hover">
              <span className="flex items-center gap-1.5 text-xs text-dim">
                <SourceIcon item={i} size={14} />
                <span className="truncate">{sourceName(i)}</span> · <TimeAgo iso={i.publishedAt} />
                {i.impact === "high" && <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-warn" />}
              </span>
              <span className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-fg">{i.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </RailCard>
  );
}

export function WhoToFollow({ limit = 3 }: { limit?: number }) {
  const { t, me, isFollowing } = useSession();
  const { data } = useLeaderboard();
  const list = (data ?? []).filter((u) => u.username !== me?.username && !isFollowing(u.username)).slice(0, limit);
  if (!list.length) return null;
  return (
    <RailCard title={t("feed.whoToFollow")} href="/social" linkLabel={t("feed.seeAll")}>
      <ul>
        {list.map((u) => (
          <li key={u.username}>
            <Link href={`/trader/${u.username}`} className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-hover">
              <Avatar name={u.username} size={40} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-strong">{u.displayName}</span>
                <span className="block truncate text-[13px] text-dim">@{u.username}</span>
              </span>
              <FollowButton username={u.username} className="rounded-full" />
            </Link>
          </li>
        ))}
      </ul>
    </RailCard>
  );
}

/** Columna derecha por defecto. */
export function RightRail({ children }: { children?: React.ReactNode }) {
  const { t } = useSession();
  const { setCommandOpen } = useUI();
  return (
    <div className="sticky top-0 flex max-h-dvh flex-col gap-4 overflow-y-auto py-3 [scrollbar-width:none]">
      <div className="flex items-center gap-2">
        <button
          onClick={() => setCommandOpen(true)}
          className="flex h-11 flex-1 items-center gap-3 rounded-full border border-line bg-surface px-4 text-left text-sm text-dim transition-colors hover:border-line-strong"
        >
          <Search className="h-[18px] w-[18px]" strokeWidth={1.9} />
          {t("nav.searchShort")}
          <kbd className="num ml-auto text-[11px]">Ctrl K</kbd>
        </button>
        <LiveStatus />
      </div>
      {children}
      <MarketNow />
      <Breaking />
      <WhoToFollow />
      <p className="px-4 pb-2 text-xs leading-relaxed text-dim">
        {t("feed.footer")} · © {new Date().getFullYear()} Inversum
      </p>
    </div>
  );
}

/** WidePage con título y subtítulo traducidos (para páginas de servidor). */
export function TWidePage({ title, subtitle, children }: { title: TKey; subtitle?: TKey; children: React.ReactNode }) {
  const { t } = useSession();
  return (
    <WidePage title={t(title)} subtitle={subtitle ? t(subtitle) : undefined}>
      {children}
    </WidePage>
  );
}
