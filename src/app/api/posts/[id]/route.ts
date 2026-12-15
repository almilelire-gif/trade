import { apiError, error, json } from "@/lib/api";
import { sessionUsername } from "@/lib/auth";
import { getStore } from "@/services/store";
import { hydratePosts, requireMe } from "@/services/social/networkService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Publicación + comentarios (hilos). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const store = await getStore();
    const post = await store.net.getPost(id, (await sessionUsername()) ?? undefined);
    if (!post) return error("post_not_found", 404);
    const [hydrated] = await hydratePosts([post]);
    return json({ post: hydrated, comments: await store.net.listPostComments(id) });
  } catch (err) {
    return apiError(err);
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const me = await requireMe();
    const { id } = await params;
    const store = await getStore();
    await store.net.deletePost(id, me.username);
    return json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
