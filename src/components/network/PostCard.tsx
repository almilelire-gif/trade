"use client";
// Publicación estilo red social: autor, texto con $TICKER, tarjeta adjunta, cita y acciones.
import { memo, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Heart, MessageCircle, MoreHorizontal, Quote, Repeat2, Send, Trash2 } from "lucide-react";
import type { PostView } from "@/lib/social";
import type { AssetQuote } from "@/lib/types";
import { usePostActions } from "@/hooks/network";
import { useSession } from "@/components/providers/Session";
import { useUI } from "@/components/providers/UIState";
import { Avatar } from "@/components/ui/Avatar";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { cn } from "@/lib/utils";
import { AttachmentView, PostEmbed, UserBadges } from "./Cards";
import { RichText } from "./RichText";

export function Popover({ trigger, children, align = "left", up = false }: { trigger: (toggle: () => void, open: boolean) => React.ReactNode; children: (close: () => void) => React.ReactNode; align?: "left" | "right"; up?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);
  return (
    <div ref={ref} className="relative">
      {trigger(() => setOpen((v) => !v), open)}
      {open && (
        <div
          role="menu"
          className={cn(
            "absolute z-50 min-w-[200px] animate-fade-in overflow-hidden rounded-xl border border-line-strong bg-elevated py-1 shadow-xl shadow-black/40",
            up ? "bottom-full mb-2" : "top-full mt-1",
            align === "right" ? "right-0" : "left-0",
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ icon: Icon, children, onClick, danger }: { icon: React.ComponentType<{ className?: string }>; children: React.ReactNode; onClick(): void; danger?: boolean }) {
  return (
    <button role="menuitem" onClick={onClick} className={cn("flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-hover", danger ? "text-bear" : "text-fg")}>
      <Icon className="h-4 w-4" /> {children}
    </button>
  );
}

function Action({ icon: Icon, count, active, activeClass, label, onClick, href }: { icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; count?: number; active?: boolean; activeClass?: string; label: string; onClick?: () => void; href?: string }) {
  const cls = cn("inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] transition-colors hover:bg-hover", active ? activeClass : "text-muted hover:text-strong");
  const inner = (
    <>
      <Icon className={cn("h-[17px] w-[17px]", active && activeClass?.includes("bear") && "fill-current")} strokeWidth={1.8} />
      {count != null && <span className="num min-w-[1ch]">{count > 0 ? count : ""}</span>}
    </>
  );
  if (href)
    return (
      <Link href={href} className={cls} title={label} aria-label={label} onClick={(e) => e.stopPropagation()}>
        {inner}
      </Link>
    );
  return (
    <button
      className={cls}
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      {inner}
    </button>
  );
}

function PostCardImpl({ post, quotes, detail = false }: { post: PostView; quotes: Record<string, AssetQuote>; detail?: boolean }) {
  const { me, t, settings, requireAuth } = useSession();
  const { openComposer, openShare } = useUI();
  const actions = usePostActions();
  const router = useRouter();

  // Repost simple: se muestra la publicación original con la cabecera "X reposteó".
  const plainRepost = !post.body && post.repostOf !== undefined && !post.attachment;
  const shown = plainRepost ? post.repostOf : post;
  if (plainRepost && !shown)
    return (
      <article className="border-b border-line-soft px-4 py-4 text-sm text-dim">
        <p className="mb-1 flex items-center gap-1.5 text-xs">
          <Repeat2 className="h-3.5 w-3.5" /> {t("post.reposted", { name: post.author.displayName })}
        </p>
        {t("post.deleted")}
      </article>
    );
  const p = shown!;
  const mine = me?.username === p.author.username;
  const compact = settings.compact && !detail;

  return (
    <article
      className={cn("cursor-pointer border-b border-line-soft px-4 transition-colors last:border-0 hover:bg-white/[0.025]", compact ? "py-3" : "py-4", detail && "cursor-default hover:bg-transparent")}
      onClick={() => !detail && router.push(`/post/${p.id}`)}
    >
      {plainRepost && (
        <p className="mb-2 flex items-center gap-1.5 pl-[56px] text-xs font-semibold text-dim">
          <Repeat2 className="h-3.5 w-3.5" />
          <Link href={`/trader/${post.author.username}`} onClick={(e) => e.stopPropagation()} className="hover:underline">
            {post.author.username === me?.username ? t("common.you") : t("post.reposted", { name: post.author.displayName })}
          </Link>
        </p>
      )}
      <div className="flex gap-3">
        <Link href={`/trader/${p.author.username}`} onClick={(e) => e.stopPropagation()} className="shrink-0">
          <Avatar name={p.author.username} size={compact ? 36 : 44} />
        </Link>
        <div className="min-w-0 flex-1">
          <header className="flex items-center gap-1.5 text-sm">
            <Link href={`/trader/${p.author.username}`} onClick={(e) => e.stopPropagation()} className="truncate font-semibold text-strong hover:underline">
              {p.author.displayName}
            </Link>
            <UserBadges user={p.author} />
            <span className="truncate text-dim">@{p.author.username}</span>
            <span className="text-dim" aria-hidden>
              ·
            </span>
            <Link href={`/post/${p.id}`} onClick={(e) => e.stopPropagation()} className="shrink-0 text-dim hover:underline">
              <TimeAgo iso={p.createdAt} />
            </Link>
            {mine && (
              <div className="ml-auto">
                <Popover
                  align="right"
                  trigger={(toggle) => (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggle();
                      }}
                      className="btn btn-ghost h-7 w-7 px-0"
                      aria-label="…"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  )}
                >
                  {(close) => (
                    <MenuItem
                      icon={Trash2}
                      danger
                      onClick={() => {
                        close();
                        if (window.confirm(t("post.deleteConfirm"))) void actions.remove(p);
                      }}
                    >
                      {t("post.delete")}
                    </MenuItem>
                  )}
                </Popover>
              </div>
            )}
          </header>

          {p.body && (
            <p className={cn("mt-1 whitespace-pre-line break-words leading-relaxed text-fg", detail ? "text-[17px]" : "text-[15px]")}>
              <RichText text={p.body} />
            </p>
          )}
          {p.attachment && (
            <div className="mt-2.5">
              <AttachmentView post={p} quotes={quotes} compact={compact} />
            </div>
          )}
          {p.repostOf !== undefined && p.body && (
            <div className="mt-2.5">
              <PostEmbed post={p.repostOf} quotes={quotes} />
            </div>
          )}

          <footer className="-ml-2 mt-2 flex items-center justify-between gap-1 pr-2 sm:max-w-[440px]">
            <Action icon={MessageCircle} count={p.commentCount} label={t("post.comment")} href={`/post/${p.id}#comments`} />
            <Popover
              trigger={(toggle) => (
                <Action icon={Repeat2} count={p.repostCount} active={p.reposted} activeClass="text-bull" label={t("post.repost")} onClick={toggle} />
              )}
            >
              {(close) => (
                <>
                  <MenuItem
                    icon={Repeat2}
                    onClick={() => {
                      close();
                      void actions.repost(p);
                    }}
                  >
                    {p.reposted ? t("post.undoRepost") : t("post.repost")}
                  </MenuItem>
                  <MenuItem
                    icon={Quote}
                    onClick={() => {
                      close();
                      if (requireAuth()) openComposer({ quote: p });
                    }}
                  >
                    {t("post.quote")}
                  </MenuItem>
                </>
              )}
            </Popover>
            <Action icon={Heart} count={p.likeCount} active={p.liked} activeClass="text-bear" label={t("post.like")} onClick={() => actions.like(p)} />
            <Action icon={Bookmark} active={p.saved} activeClass="text-brand-text [&>svg]:fill-current" label={p.saved ? t("post.unsave") : t("post.save")} onClick={() => actions.save(p)} />
            <Action icon={Send} label={t("post.share")} onClick={() => requireAuth() && openShare({ kind: "post", postId: p.id })} />
          </footer>
        </div>
      </div>
    </article>
  );
}

export const PostCard = memo(PostCardImpl);
