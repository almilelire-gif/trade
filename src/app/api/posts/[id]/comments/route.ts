import { apiError, error, json, rateLimited, readJson } from "@/lib/api";
import { COMMENT_MAX } from "@/lib/social";
import { getStore } from "@/services/store";
import { requireMe } from "@/services/social/networkService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Comentar o responder en hilo: { body, parentId? } */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (rateLimited(req, "post-comment", 15)) return error("rate_limited", 429);
  try {
    const me = await requireMe();
    const { id } = await params;
    const b = await readJson<{ body?: string; parentId?: string }>(req);
    const body = (b?.body ?? "").trim();
    if (!body || body.length > COMMENT_MAX) return error("comment_length");
    const store = await getStore();
    const comment = await store.net.addPostComment(id, me.username, body, typeof b?.parentId === "string" ? b.parentId : null);
    return json({ comment }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
