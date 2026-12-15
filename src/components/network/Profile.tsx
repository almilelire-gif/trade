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
      <div className="mx-auto max-w-[980px] space-y-4">
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  if (isError || !p)
    return (
      <div className="panel mx-auto max-w-[980px]">
        <EmptyState icon={UserX} title={t("profile.notFound")} body={t("profile.notFoundBody", { user: username })} />
      </div>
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

  return (
    <div className="mx-auto max-w-[980px] space-y-5">
      <section className="panel p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <Avatar name={p.username} size={88} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-strong">{p.displayName}</h1>
              <UserBadges user={p} />
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-dim">
              @{p.username}
              {p.followsYou && <span className="rounded-[3px] bg-hover px-1.5 py-px text-[11px] text-muted">{t("profile.followsYou")}</span>}
            </p>
            {p.bio && <p className="mt-3 max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-fg">{p.bio}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-dim">
              <span className="inline-flex h-5 items-center rounded-[3px] bg-hover px-2 text-[11px] text-muted">{t(STYLE_KEY[p.style] ?? "settings.styleSwing")}</span>
              <PortfolioTypeBadge type={p.portfolioType} />
              <span className="flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5" /> {t("common.joined")} {new Date(p.joinedAt).toLocaleDateString(LOCALE[t.lang], { month: "long", year: "numeric" })}
              </span>
            </div>
            <div className="mt-3 flex gap-4 text-sm">
              <button onClick={() => setFollows("following")} className="hover:underline">
                <span className="num font-semibold text-strong">{p.following.toLocaleString(LOCALE[t.lang])}</span> <span className="text-dim">{t("common.following")}</span>
              </button>
              <button onClick={() => setFollows("followers")} className="hover:underline">
                <span className="num font-semibold text-strong">{p.followers.toLocaleString(LOCALE[t.lang])}</span> <span className="text-dim">{t("common.followers")}</span>
              </button>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {isMe ? (
              <>
                <Link href="/settings" className="btn h-10">
                  <Pencil className="h-4 w-4" /> {t("profile.edit")}
                </Link>
                <button className="btn btn-primary h-10" onClick={() => openNewTrade()}>
                  <Plus className="h-4 w-4" /> {t("nav.publishTrade")}
                </button>
              </>
            ) : (
              <>
                {(p.canMessage || !me) && (
                  <button className="btn h-10" onClick={() => void message()} title={t("common.message")}>
                    <Mail className="h-4 w-4" /> <span className="hidden sm:inline">{t("common.message")}</span>
                  </button>
                )}
                <FollowButton username={p.username} className="h-10 px-4 text-sm" />
              </>
            )}
          </div>
        </div>
      </section>

      <div className="flex gap-1 overflow-x-auto border-b border-line" role="tablist">
        {tabs.map(([v, label]) => (
          <button
            key={v}
            role="tab"
            aria-selected={tab === v}
            onClick={() => setTab(v)}
            className={cn("relative h-11 shrink-0 px-4 text-sm font-medium transition-colors", tab === v ? "text-strong" : "text-dim hover:text-strong")}
          >
            {label}
            {v === "posts" && <span className="num ml-1.5 text-xs font-normal text-dim">{p.posts}</span>}
            {tab === v && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded bg-brand" />}
          </button>
        ))}
      </div>

      {tab === "posts" && (
        <section className="panel overflow-visible">
          <PostList feed="user" username={p.username} empty={<p className="p-6 text-center text-sm text-dim">{t("profile.noPosts")}</p>} />
        </section>
      )}
      {tab === "trades" && <TraderProfile username={p.username} embedded />}
      {tab === "saved" && isMe && (
        <section className="panel overflow-visible">
          <p className="border-b border-line-soft px-4 py-2.5 text-xs text-dim">{t("profile.savedPrivate")}</p>
          <PostList feed="saved" empty={<p className="p-6 text-center text-sm text-dim">{t("profile.noSaved")}</p>} />
        </section>
      )}
      {tab === "charts" && (
        <div className={cn("grid grid-cols-1 gap-5", isMe && "lg:grid-cols-2")}>
          {isMe && <WatchlistPanel className="max-h-[640px] self-start" />}
          <section className="panel self-start overflow-visible">
            <div className="panel-header">
              <h2 className="panel-title">{t("profile.sharedCharts")}</h2>
            </div>
            <PostList feed="charts" username={p.username} empty={<p className="p-6 text-center text-sm text-dim">{t("profile.noCharts")}</p>} />
          </section>
        </div>
      )}

      <FollowsModal username={p.username} kind={follows} onClose={() => setFollows(null)} />
    </div>
  );
}
