"use client";
// Feed de publicaciones con pestañas, «historias» del mercado, editor y paginación;
// la columna derecha mantiene a mano el mercado, la última hora y a quién seguir.
import { useMemo, useState } from "react";
import Link from "next/link";
import { Inbox, RefreshCw, Users } from "lucide-react";
import type { PostView } from "@/lib/social";
import { usePosts, type FeedKind } from "@/hooks/network";
import { useMarket } from "@/hooks/queries";
import { useSession } from "@/components/providers/Session";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { ColumnHeader, FeedColumns } from "@/components/layout/Columns";
import { Composer } from "./Composer";
import { MoversStrip } from "./MoversStrip";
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

export function SocialHome() {
  const { me, t } = useSession();
  const [tab, setTab] = useState<"all" | "following">("all");
  const feed = tab === "following" && me ? "following" : "all";
  return (
    <FeedColumns>
      <ColumnHeader
        mobileTitle={false}
        title={t("nav.home")}
        tabs={[
          { value: "all", label: t("feed.forYou"), active: tab === "all", onClick: () => setTab("all") },
          { value: "following", label: t("feed.following"), active: tab === "following", onClick: () => setTab("following") },
        ]}
      />
      <MoversStrip />
      {/* En el móvil se publica con el botón «+» de la barra inferior. */}
      <Composer className={me ? "hidden border-b border-line sm:flex" : "border-b border-line"} />
      <PostList
        key={feed}
        feed={feed}
        empty={
          <EmptyState icon={Users} title={t("feed.empty")} body={tab === "following" ? t("feed.emptyFollowing") : undefined}>
            <Link href="/social" className="btn btn-primary mt-2 rounded-full px-5">
              {t("feed.discover")}
            </Link>
          </EmptyState>
        }
      />
    </FeedColumns>
  );
}
