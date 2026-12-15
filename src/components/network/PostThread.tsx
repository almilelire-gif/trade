"use client";
// Detalle de una publicación con comentarios en hilo (respuestas anidadas).
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CornerDownRight, FileQuestion } from "lucide-react";
import type { PostCommentView } from "@/lib/social";
import { COMMENT_MAX } from "@/lib/social";
import { usePost } from "@/hooks/network";
import { useMarket } from "@/hooks/queries";
import { api, useSession } from "@/components/providers/Session";
import { useToast } from "@/components/providers/Toaster";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { cn } from "@/lib/utils";
import { PostCard } from "./PostCard";
import { RichText } from "./RichText";
import { UserBadges } from "./Cards";

function CommentBox({ postId, parent, onDone, autoFocus }: { postId: string; parent?: PostCommentView; onDone?(): void; autoFocus?: boolean }) {
  const { me, t, requireAuth } = useSession();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!requireAuth() || !text.trim()) return;
    setBusy(true);
    try {
      await api(`/api/posts/${postId}/comments`, { body: { body: text.trim(), parentId: parent?.id } });
      setText("");
      await qc.invalidateQueries({ queryKey: ["post", postId] });
      void qc.invalidateQueries({ queryKey: ["posts"] });
      onDone?.();
    } catch (err) {
      toast({ tone: "error", title: t.err(err) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-start gap-3">
      <Avatar name={me?.username ?? "?"} size={32} />
      <div className="min-w-0 flex-1">
        {parent && <p className="mb-1 text-xs text-dim">{t("post.replyTo", { user: parent.author.username })}</p>}
        <div className="flex gap-2">
          <input
            autoFocus={autoFocus}
            value={text}
            onFocus={() => !me && requireAuth()}
            onChange={(e) => setText(e.target.value.slice(0, COMMENT_MAX))}
            onKeyDown={(e) => e.key === "Enter" && void send()}
            placeholder={t("post.writeComment")}
            className="input h-10 text-sm"
          />
          <button onClick={() => void send()} disabled={busy || !text.trim()} className="btn btn-primary h-10 shrink-0">
            {parent ? t("post.reply") : t("post.comment")}
          </button>
        </div>
      </div>
    </div>
  );
}

function CommentItem({ c, replies, postId }: { c: PostCommentView; replies: PostCommentView[]; postId: string }) {
  const { t } = useSession();
  const [replying, setReplying] = useState(false);
  return (
    <li className="py-3">
      <div className="flex gap-3">
        <Link href={`/trader/${c.author.username}`} className="shrink-0">
          <Avatar name={c.author.username} size={34} />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-sm">
            <Link href={`/trader/${c.author.username}`} className="truncate font-medium text-strong hover:underline">
              {c.author.displayName}
            </Link>
            <UserBadges user={c.author} />
            <span className="truncate text-dim">
              @{c.author.username} · <TimeAgo iso={c.createdAt} />
            </span>
          </p>
          <p className="mt-0.5 whitespace-pre-line break-words text-[15px] leading-relaxed text-fg">
            <RichText text={c.body} />
          </p>
          <button onClick={() => setReplying((v) => !v)} className="mt-1 text-xs text-dim hover:text-strong">
            {t("post.reply")}
          </button>
          {replies.length > 0 && (
            <ul className="mt-1 border-l border-line pl-4">
              {replies.map((r) => (
                <li key={r.id} className="py-2">
                  <p className="flex items-center gap-1.5 text-sm">
                    <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-dim" />
                    <Avatar name={r.author.username} size={22} />
                    <Link href={`/trader/${r.author.username}`} className="truncate font-medium text-strong hover:underline">
                      {r.author.displayName}
                    </Link>
                    <UserBadges user={r.author} />
                    <span className="truncate text-dim">
                      · <TimeAgo iso={r.createdAt} />
                    </span>
                  </p>
                  <p className="mt-0.5 pl-[50px] text-[15px] leading-relaxed text-fg">
                    <RichText text={r.body} />
                  </p>
                </li>
              ))}
            </ul>
          )}
          {replying && (
            <div className="mt-2">
              <CommentBox postId={postId} parent={c} autoFocus onDone={() => setReplying(false)} />
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

export function PostThread({ id }: { id: string }) {
  const { t } = useSession();
  const router = useRouter();
  const { map } = useMarket();
  const { data, isLoading, isError } = usePost(id);
  const tree = useMemo(() => {
    const comments = data?.comments ?? [];
    const top = comments.filter((c) => !c.parentId);
    const byParent = new Map<string, PostCommentView[]>();
    for (const c of comments) if (c.parentId) byParent.set(c.parentId, [...(byParent.get(c.parentId) ?? []), c]);
    return top.map((c) => ({ c, replies: byParent.get(c.id) ?? [] }));
  }, [data]);

  return (
    <div className="mx-auto max-w-[680px]">
      <div className="mb-3 flex items-center gap-3">
        <button onClick={() => (history.length > 1 ? router.back() : router.push("/"))} className="btn btn-ghost h-9 w-9 px-0" aria-label={t("common.back")}>
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-xl font-semibold text-strong">{t("post.title")}</h1>
      </div>
      <section className="panel overflow-visible">
        {isLoading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-28 w-full" />
          </div>
        ) : isError || !data ? (
          <EmptyState icon={FileQuestion} title={t("post.notFound")} />
        ) : (
          <>
            <PostCard post={data.post} quotes={map} detail />
            <div id="comments" className="scroll-mt-24 border-t border-line px-4 py-4">
              <h2 className="mb-3 text-sm font-semibold text-strong">
                {t("post.comments")} <span className="num font-normal text-dim">{data.comments.length}</span>
              </h2>
              <CommentBox postId={data.post.id} />
              <ul className={cn("mt-2 divide-y divide-line-soft")}>
                {tree.map(({ c, replies }) => (
                  <CommentItem key={c.id} c={c} replies={replies} postId={data.post.id} />
                ))}
              </ul>
              {!tree.length && <p className="py-4 text-sm text-dim">{t("post.noComments")}</p>}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
