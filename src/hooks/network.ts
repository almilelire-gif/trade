"use client";
// Consultas y acciones de la red social (TanStack Query).
import { useInfiniteQuery, useQuery, useQueryClient, type InfiniteData, type QueryClient } from "@tanstack/react-query";
import type { ConversationView, MessageView, PostCommentView, PostView, ProfileView, PublicUser } from "@/lib/social";
import type { TradeView } from "@/lib/types";
import { registerUsers } from "@/lib/avatars";
import { api, useSession } from "@/components/providers/Session";
import { useToast } from "@/components/providers/Toaster";

export type FeedKind = "all" | "following" | "user" | "saved" | "charts" | "symbol";

function remember(posts: PostView[]) {
  registerUsers(posts.flatMap((p) => [p.author, p.repostOf?.author]));
  return posts;
}

/** Intervalo de refresco según Ajustes → Actualización en vivo. */
export function useLiveInterval(realtime: number, normal: number): number | false {
  const { settings } = useSession();
  return settings.liveMode === "realtime" ? realtime : settings.liveMode === "normal" ? normal : false;
}

export function usePosts(params: { feed: FeedKind; username?: string; symbol?: string; limit?: number; enabled?: boolean }) {
  const { me } = useSession();
  const interval = useLiveInterval(20_000, 60_000);
  const limit = params.limit ?? 15;
  return useInfiniteQuery({
    queryKey: ["posts", params.feed, params.username ?? "", params.symbol ?? "", me?.username ?? ""],
    enabled: params.enabled !== false,
    initialPageParam: "",
    queryFn: async ({ pageParam }) => {
      const sp = new URLSearchParams({ feed: params.feed, limit: String(limit) });
      if (params.username) sp.set("username", params.username);
      if (params.symbol) sp.set("symbol", params.symbol);
      if (pageParam) sp.set("before", pageParam);
      const r = await api<{ posts: PostView[] }>(`/api/posts?${sp}`);
      return remember(r.posts);
    },
    getNextPageParam: (last) => (last.length >= limit ? last[last.length - 1].createdAt : undefined),
    refetchInterval: interval,
  });
}

export function usePost(id: string) {
  return useQuery({
    queryKey: ["post", id],
    queryFn: async () => {
      const r = await api<{ post: PostView; comments: PostCommentView[] }>(`/api/posts/${encodeURIComponent(id)}`);
      remember([r.post]);
      registerUsers(r.comments.map((c) => c.author));
      return r;
    },
    refetchInterval: 30_000,
  });
}

export function useProfile(username: string) {
  const { me } = useSession();
  return useQuery({
    queryKey: ["profile", username, me?.username ?? ""],
    queryFn: async () => {
      const r = await api<{ profile: ProfileView }>(`/api/users/${encodeURIComponent(username)}`);
      registerUsers([r.profile]);
      return r.profile;
    },
    retry: (n, err) => (err as Error).message !== "user_not_found" && n < 2,
  });
}

export function useFollows(username: string, kind: "followers" | "following" | null) {
  return useQuery({
    queryKey: ["follows", username, kind],
    enabled: !!kind,
    queryFn: async () => {
      const r = await api<{ users: PublicUser[] }>(`/api/users/${encodeURIComponent(username)}/follows?kind=${kind}`);
      registerUsers(r.users);
      return r.users;
    },
  });
}

export function useUserSearch(q: string, enabled = true) {
  return useQuery({
    queryKey: ["users", q],
    enabled,
    queryFn: async () => {
      const r = await api<{ users: PublicUser[] }>(`/api/users?q=${encodeURIComponent(q)}`);
      registerUsers(r.users);
      return r.users;
    },
    staleTime: 30_000,
  });
}

export function useConversations() {
  const { me } = useSession();
  return useQuery({
    queryKey: ["dm", "list", me?.username],
    enabled: !!me,
    queryFn: async () => {
      const r = await api<{ conversations: ConversationView[]; unread: number }>("/api/messages");
      registerUsers(r.conversations.map((c) => c.other));
      return r;
    },
    refetchInterval: 15_000,
  });
}

export interface ConversationData {
  conversation: ConversationView;
  messages: MessageView[];
  posts: Record<string, PostView>;
  trades: Record<string, TradeView>;
}

export function useConversation(id: string | null) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: ["dm", "conv", id],
    enabled: !!id,
    queryFn: async () => {
      const r = await api<ConversationData>(`/api/messages/${encodeURIComponent(id!)}`);
      registerUsers([r.conversation.other]);
      // Al abrirla se marca como leída: refresca contadores.
      void qc.invalidateQueries({ queryKey: ["dm", "list"] });
      void qc.invalidateQueries({ queryKey: ["me"] });
      return r;
    },
    refetchInterval: 4_000,
  });
}

// ─── Acciones sobre publicaciones (optimistas) ───────────────────────────────

function mapPost(p: PostView, id: string, fn: (p: PostView) => PostView): PostView {
  const next = p.id === id ? fn(p) : p;
  return next.repostOf && next.repostOf.id === id ? { ...next, repostOf: fn(next.repostOf) } : next;
}

export function patchPost(qc: QueryClient, id: string, fn: (p: PostView) => PostView) {
  qc.setQueriesData<InfiniteData<PostView[]>>({ queryKey: ["posts"] }, (data) =>
    data ? { ...data, pages: data.pages.map((page) => page.map((p) => mapPost(p, id, fn))) } : data,
  );
  qc.setQueriesData<{ post: PostView; comments: PostCommentView[] }>({ queryKey: ["post"] }, (data) => (data ? { ...data, post: mapPost(data.post, id, fn) } : data));
}

export function usePostActions() {
  const qc = useQueryClient();
  const { requireAuth, t } = useSession();
  const { toast } = useToast();

  const run = async (id: string, optimistic: (p: PostView) => PostView, undo: (p: PostView) => PostView, call: () => Promise<unknown>) => {
    if (!requireAuth()) return;
    patchPost(qc, id, optimistic);
    try {
      await call();
    } catch (err) {
      patchPost(qc, id, undo);
      toast({ tone: "error", title: t.err(err) });
    }
  };

  return {
    like: (p: PostView) => {
      const on = !p.liked;
      return run(
        p.id,
        (x) => ({ ...x, liked: on, likeCount: Math.max(0, x.likeCount + (on ? 1 : -1)) }),
        (x) => ({ ...x, liked: !on, likeCount: Math.max(0, x.likeCount + (on ? -1 : 1)) }),
        () => api(`/api/posts/${p.id}/like`, { body: { on } }),
      );
    },
    save: (p: PostView) => {
      const on = !p.saved;
      return run(
        p.id,
        (x) => ({ ...x, saved: on }),
        (x) => ({ ...x, saved: !on }),
        async () => {
          await api(`/api/posts/${p.id}/save`, { body: { on } });
          toast({ tone: "success", title: on ? t("common.saved") : t("post.unsave") });
          void qc.invalidateQueries({ queryKey: ["posts", "saved"] });
        },
      );
    },
    repost: (p: PostView) => {
      const on = !p.reposted;
      return run(
        p.id,
        (x) => ({ ...x, reposted: on, repostCount: Math.max(0, x.repostCount + (on ? 1 : -1)) }),
        (x) => ({ ...x, reposted: !on, repostCount: Math.max(0, x.repostCount + (on ? -1 : 1)) }),
        async () => {
          await api(`/api/posts/${p.id}/repost`, { body: { on } });
          void qc.invalidateQueries({ queryKey: ["posts"] });
        },
      );
    },
    remove: async (p: PostView) => {
      if (!requireAuth()) return;
      try {
        await api(`/api/posts/${p.id}`, { method: "DELETE" });
        toast({ tone: "success", title: t("post.removed") });
        void qc.invalidateQueries({ queryKey: ["posts"] });
        void qc.invalidateQueries({ queryKey: ["profile"] });
      } catch (err) {
        toast({ tone: "error", title: t.err(err) });
      }
    },
  };
}
