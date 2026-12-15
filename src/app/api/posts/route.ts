import { apiError, error, json, rateLimited, readJson } from "@/lib/api";
import { sessionUsername } from "@/lib/auth";
import { POST_MAX, parseAttachment, type Attachment } from "@/lib/social";
import { getStore } from "@/services/store";
import type { PostFeed } from "@/services/store/networkTypes";
import { hydratePosts, maybeSeedNews, requireMe } from "@/services/social/networkService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const FEEDS: PostFeed[] = ["all", "following", "user", "saved", "charts", "symbol"];

/** Feed de publicaciones: ?feed=all|following|user|saved|charts|symbol&username=&symbol=&before=&limit= */
export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const feed = (FEEDS.includes(sp.get("feed") as PostFeed) ? sp.get("feed") : "all") as PostFeed;
    const viewer = (await sessionUsername()) ?? undefined;
    if ((feed === "following" || feed === "saved") && !viewer) return error("auth_required", 401);
    const store = await getStore();
    const before = sp.get("before");
    const posts = await store.net.listPosts({
      feed,
      viewer,
      username: sp.get("username")?.toLowerCase() ?? undefined,
      symbol: sp.get("symbol")?.toUpperCase() ?? undefined,
      before: before && !Number.isNaN(Date.parse(before)) ? before : undefined,
      limit: Math.min(Math.max(Number(sp.get("limit")) || 20, 1), 50),
    });
    if (feed === "all") maybeSeedNews();
    return json({ posts: await hydratePosts(posts) });
  } catch (err) {
    return apiError(err);
  }
}

/** Publicar: { body, attachment?, repostOfId? } (cita si hay body + repostOfId). */
export async function POST(req: Request) {
  if (rateLimited(req, "post", 12)) return error("rate_limited", 429);
  try {
    const me = await requireMe();
    const b = await readJson<{ body?: string; attachment?: unknown; repostOfId?: string }>(req);
    if (!b) return error("invalid_json");
    const body = (b.body ?? "").trim();
    const attachment = b.attachment ? (parseAttachment(b.attachment) as Attachment | null) : null;
    if (b.attachment && !attachment) return error("invalid_attachment");
    const repostOfId = typeof b.repostOfId === "string" ? b.repostOfId : null;
    if (body.length > POST_MAX) return error("post_too_long");
    if (!body && !attachment) return error("post_empty");
    const store = await getStore();
    if (attachment?.kind === "trade") {
      const t = await store.getTrade(attachment.tradeId);
      if (!t || t.username !== me.username) return error("invalid_attachment");
    }
    const post = await store.net.createPost({ author: me.username, body, attachment, repostOfId });
    return json({ post: (await hydratePosts([post]))[0] }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
