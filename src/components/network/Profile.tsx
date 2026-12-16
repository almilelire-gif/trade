"use client";
// Perfil social: cabecera (foto, bio, seguidores/siguiendo, seguir y mensaje) y
// pestañas Publicaciones · Trades · Guardados · Gráficos y favoritos.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Mail, Pencil, Plus, UserX } from "lucide-react";
import { useFollows, useProfile } from "@/hooks/network";
import { api, useSession } from "@/components/providers/Session";
import { useUI } from "@/components/providers/UIState";
import { useToast } from "@/components/providers/Toaster";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { PortfolioTypeBadge } from "@/components/ui/Disclaimer";
import { FollowButton } from "@/components/social/FollowButton";
import { TraderProfile } from "@/components/social/TraderProfile";
import { WatchlistPanel } from "@/components/watchlist/WatchlistPanel";
import { LOCALE } from "@/lib/i18n";
import type { TKey } from "@/lib/i18n";
import type { TraderStyle } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ColumnHeader, FeedColumns } from "@/components/layout/Columns";
import { UserBadges } from "./Cards";
import { PostList } from "./SocialFeed";

export const STYLE_KEY: Record<TraderStyle, TKey> = {
  DAY_TRADER: "settings.styleDay",
  SWING: "settings.styleSwing",
  VALUE: "settings.styleValue",
  CRYPTO: "settings.styleCrypto",
};

type Tab = "posts" | "trades" | "saved" | "charts";

function FollowsModal({ username, kind, onClose }: { username: string; kind: "followers" | "following" | null; onClose(): void }) {
  const { t } = useSession();
  const { data, isLoading } = useFollows(username, kind);
  return (
    <Modal open={!!kind} onClose={onClose} title={kind === "following" ? t("profile.followingTitle") : t("profile.followersTitle")}>
      <div className="px-3 pb-4">
        {isLoading ? (
          <SkeletonRows rows={4} className="p-2" />
        ) : data?.length ? (
          <ul>
            {data.map((u) => (
              <li key={u.username}>
                <Link href={`/trader/${u.username}`} onClick={onClose} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-hover">
                  <Avatar name={u.username} size={38} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-strong">
                      <span className="truncate">{u.displayName}</span> <UserBadges user={u} />
                    </span>
                    <span className="block truncate text-xs text-dim">@{u.username}</span>
                  </span>
                  <FollowButton username={u.username} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-2 py-6 text-center text-sm text-dim">{t("profile.noFollows")}</p>
        )}
      </div>
    </Modal>
  );
}

export function ProfilePage({ username }: { username: string }) {
  const { me, t, requireAuth } = useSession();
  const { openNewTrade } = useUI();
  const { toast } = useToast();
  const router = useRouter();
  const { data: p, isLoading, isError } = useProfile(username);
  const [tab, setTab] = useState<Tab>("posts");
  const [follows, setFollows] = useState<"followers" | "following" | null>(null);
  const isMe = me?.username === username;

  if (isLoading)
    return (
      <FeedColumns wide>
        <ColumnHeader back title={<Skeleton className="h-5 w-40" />} />
        <Skeleton className="h-36 w-full rounded-none" />
        <div className="space-y-3 p-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-16 w-full" />
        </div>
      </FeedColumns>
    );
  if (isError || !p)
    return (
      <FeedColumns wide>
        <ColumnHeader back title={t("nav.profile")} />
        <EmptyState icon={UserX} title={t("profile.notFound")} body={t("profile.notFoundBody", { user: username })} />
      </FeedColumns>
    );

  const message = async () => {
    if (!requireAuth()) return;
    try {
      const { id } = await api<{ id: string }>("/api/messages", { body: { to: p.username } });
      router.push(`/messages?c=${id}`);
    } catch (err) {
      toast({ tone: "error", title: t.err(err) });
    }
  };

  const tabs: [Tab, string][] = [
    ["posts", t("profile.posts")],
    ["trades", t("profile.trades")],
    ...(isMe ? ([["saved", t("profile.saved")]] as [Tab, string][]) : []),
    ["charts", t("profile.charts")],
  ];

  // Portada con un degradado propio de cada usuario, siempre en la gama fría de la marca.
  const hue = 195 + ([...p.username].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) % 95);

  return (
    <FeedColumns wide>
      <ColumnHeader back title={p.displayName} subtitle={`${p.posts.toLocaleString(LOCALE[t.lang])} ${t("profile.posts").toLowerCase()}`} />
      <section>
        <div
          className="h-32 sm:h-44"
          style={{ background: `radial-gradient(120% 140% at 15% 0%, hsl(${hue} 60% 38%) 0%, hsl(${hue + 25} 45% 20%) 50%, #12151C 100%)` }}
          aria-hidden
        />
        <div className="px-4 pb-4">
          <div className="flex items-start justify-between gap-3">
            <Avatar name={p.username} size={128} className="-mt-12 !h-[88px] !w-[88px] ring-4 ring-canvas sm:-mt-16 sm:!h-[128px] sm:!w-[128px]" />
            <div className="mt-3 flex shrink-0 flex-wrap justify-end gap-2">
              {isMe ? (
                <>
                  <Link href="/settings" className="btn h-9 rounded-full px-4 font-semibold">
                    <Pencil className="h-4 w-4" /> {t("profile.edit")}
                  </Link>
                  <button className="btn btn-primary h-9 rounded-full px-4 font-semibold" onClick={() => openNewTrade()}>
                    <Plus className="h-4 w-4" /> <span className="hidden sm:inline">{t("nav.publishTrade")}</span>
                  </button>
                </>
              ) : (
                <>
                  {(p.canMessage || !me) && (
                    <button className="btn h-9 w-9 rounded-full px-0" onClick={() => void message()} title={t("common.message")} aria-label={t("common.message")}>
                      <Mail className="h-4 w-4" />
                    </button>
                  )}
                  <FollowButton username={p.username} className="h-9 px-5 text-sm" />
                </>
              )}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-bold leading-tight tracking-tight text-strong">{p.displayName}</h1>
            <UserBadges user={p} />
          </div>
          <p className="flex flex-wrap items-center gap-2 text-[15px] text-dim">
            @{p.username}
            {p.followsYou && <span className="rounded bg-hover px-1.5 py-px text-[11px] text-muted">{t("profile.followsYou")}</span>}
          </p>
          {p.bio && <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-fg">{p.bio}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-dim">
            <span className="inline-flex h-6 items-center rounded-full bg-hover px-2.5 text-xs text-soft">{t(STYLE_KEY[p.style] ?? "settings.styleSwing")}</span>
            <PortfolioTypeBadge type={p.portfolioType} />
            <span className="flex items-center gap-1">
              <CalendarDays className="h-4 w-4" /> {t("common.joined")} {new Date(p.joinedAt).toLocaleDateString(LOCALE[t.lang], { month: "long", year: "numeric" })}
            </span>
          </div>
          <div className="mt-3 flex gap-5 text-sm">
            <button onClick={() => setFollows("following")} className="hover:underline">
              <span className="num font-semibold text-strong">{p.following.toLocaleString(LOCALE[t.lang])}</span> <span className="text-dim">{t("common.following")}</span>
            </button>
            <button onClick={() => setFollows("followers")} className="hover:underline">
              <span className="num font-semibold text-strong">{p.followers.toLocaleString(LOCALE[t.lang])}</span> <span className="text-dim">{t("common.followers")}</span>
            </button>
          </div>
        </div>
      </section>

      <div className="flex overflow-x-auto border-b border-line [scrollbar-width:none]" role="tablist">
        {tabs.map(([v, label]) => (
          <button
            key={v}
            role="tab"
            aria-selected={tab === v}
            onClick={() => setTab(v)}
            className={cn("relative h-[52px] min-w-[96px] flex-1 shrink-0 whitespace-nowrap px-4 text-[15px] transition-colors hover:bg-hover/70", tab === v ? "font-semibold text-strong" : "font-medium text-dim")}
          >
            {label}
            {tab === v && <span className="absolute bottom-0 left-1/2 h-1 w-12 -translate-x-1/2 rounded-full bg-brand" />}
          </button>
        ))}
      </div>

      {tab === "posts" && <PostList feed="user" username={p.username} empty={<p className="p-8 text-center text-sm text-dim">{t("profile.noPosts")}</p>} />}
      {tab === "trades" && (
        <div className="p-3 sm:p-4">
          <TraderProfile username={p.username} embedded />
        </div>
      )}
      {tab === "saved" && isMe && (
        <>
          <p className="border-b border-line-soft px-4 py-2.5 text-xs text-dim">{t("profile.savedPrivate")}</p>
          <PostList feed="saved" empty={<p className="p-8 text-center text-sm text-dim">{t("profile.noSaved")}</p>} />
        </>
      )}
      {tab === "charts" && (
        <>
          {isMe && (
            <div className="border-b border-line p-3 sm:p-4">
              <WatchlistPanel className="max-h-[520px]" />
            </div>
          )}
          <h2 className="px-4 pb-1 pt-4 text-[17px] font-bold text-strong">{t("profile.sharedCharts")}</h2>
          <PostList feed="charts" username={p.username} empty={<p className="p-8 text-center text-sm text-dim">{t("profile.noCharts")}</p>} />
        </>
      )}

      <FollowsModal username={p.username} kind={follows} onClose={() => setFollows(null)} />
    </FeedColumns>
  );
}
