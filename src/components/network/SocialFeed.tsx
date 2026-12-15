"use client";
// Feed de publicaciones con pestañas, editor y paginación; columna lateral con el
// mercado siempre a mano (mapa, última hora y a quién seguir).
import { useMemo, useState } from "react";
import Link from "next/link";
import { Inbox, RefreshCw, Users } from "lucide-react";
import type { PostView } from "@/lib/social";
import { usePosts, type FeedKind } from "@/hooks/network";
import { useLeaderboard, useMarket } from "@/hooks/queries";
import { useSession } from "@/components/providers/Session";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Change } from "@/components/ui/Price";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { HeatmapPanel } from "@/components/heatmap/HeatmapPanel";
import { LiveFeedStream } from "@/components/feed/LiveFeedStream";
import { FollowButton } from "@/components/social/FollowButton";
import { cn } from "@/lib/utils";
import { Composer } from "./Composer";
import { PostCard } from "./PostCard";

/** Lista paginada de publicaciones. */
export function PostList({ feed, username, symbol, empty, limit }: { feed: FeedKind; username?: string; symbol?: string; empty?: React.ReactNode; limit?: number }) {
  const { t, settings } = useSession();
  const { map } = useMarket();
  const q = usePosts({ feed, username, symbol, limit });
  const posts = useMemo<PostView[]>(() => {
    const seen = new Set<string>();
    return (q.data?.pages.flat() ?? []).filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
  }, [q.data]);

  if (q.isLoading) return <SkeletonRows rows={5} className="p-4" />;
  if (q.isError)
    return (
      <div className="p-6 text-center text-sm text-dim">
        {t.err(q.error)}{" "}
        <button className="text-brand-text hover:underline" onClick={() => void q.refetch()}>
          {t("common.retry")}
        </button>
      </div>
    );
  if (!posts.length) return <>{empty ?? <EmptyState icon={Inbox} title={t("feed.empty")} />}</>;
  return (
    <div>
      {posts.map((p) => (
        <PostCard key={p.id} post={p} quotes={map} />
      ))}
      {q.hasNextPage && (
        <div className="p-4 text-center">
          <button className="btn h-9" disabled={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
            {q.isFetchingNextPage ? t("common.loading") : t("common.loadMore")}
          </button>
        </div>
      )}
      {settings.liveMode === "manual" && (
        <div className="border-t border-line-soft p-3 text-center">
          <button className="inline-flex items-center gap-1.5 text-xs text-dim hover:text-strong" onClick={() => void q.refetch()}>
            <RefreshCw className="h-3.5 w-3.5" /> {t("feed.paused")} · {t("feed.refresh")}
          </button>
        </div>
      )}
    </div>
  );
}

function WhoToFollow() {
  const { t, me, isFollowing } = useSession();
  const { data } = useLeaderboard();
  const list = (data ?? []).filter((u) => u.username !== me?.username && !isFollowing(u.username)).slice(0, 4);
  if (!list.length) return null;
  return (
    <section className="panel">
      <div className="panel-header">
        <h2 className="panel-title">{t("feed.whoToFollow")}</h2>
        <Link href="/social" className="text-xs text-brand-text hover:underline">
          {t("feed.seeAll")}
        </Link>
      </div>
      <ul className="px-2 pb-2">
        {list.map((u) => (
          <li key={u.username}>
            <Link href={`/trader/${u.username}`} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-hover">
              <Avatar name={u.username} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-strong">{u.displayName}</span>
                <span className="flex items-center gap-1.5 text-xs text-dim">
                  @{u.username} · <Change value={u.stats.totalReturn} digits={1} />
                </span>
              </span>
              <FollowButton username={u.username} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SocialHome() {
  const { me, t } = useSession();
  const [tab, setTab] = useState<"all" | "following">("all");
  const feed = tab === "following" && me ? "following" : "all";
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,660px)_minmax(0,1fr)]">
      <section className="panel min-w-0 self-start overflow-visible">
        <div className="flex border-b border-line" role="tablist">
          {(
            [
              ["all", t("feed.forYou")],
              ["following", t("feed.following")],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              role="tab"
              aria-selected={tab === v}
              onClick={() => setTab(v)}
              className={cn("relative h-12 flex-1 text-sm font-medium transition-colors hover:bg-hover", tab === v ? "text-strong" : "text-dim")}
            >
              {label}
              {tab === v && <span className="absolute inset-x-1/3 bottom-0 h-0.5 rounded bg-brand" />}
            </button>
          ))}
        </div>
        <Composer className="border-b border-line" />
        <PostList
          key={feed}
          feed={feed}
          empty={
            <EmptyState icon={Users} title={t("feed.empty")} body={tab === "following" ? t("feed.emptyFollowing") : undefined}>
              <Link href="/social" className="btn btn-primary mt-2">
                {t("feed.discover")}
              </Link>
            </EmptyState>
          }
        />
      </section>

      <aside className="min-w-0 space-y-5 lg:sticky lg:top-[76px] lg:max-h-[calc(100dvh-92px)] lg:self-start lg:overflow-y-auto lg:pb-2 [scrollbar-width:thin]">
        <HeatmapPanel compact className="h-[380px]" />
        <LiveFeedStream dense limit={25} tabs={["all", "high", "watchlist"]} title={t("feed.breaking")} subtitle={t("feed.breakingSub")} className="h-[520px]" />
        <WhoToFollow />
      </aside>
    </div>
  );
}
