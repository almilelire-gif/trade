import { apiError, error, json, rateLimited, readJson } from "@/lib/api";
import { getStore } from "@/services/store";
import { requireMe } from "@/services/social/networkService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Me gusta: { on: boolean } */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (rateLimited(req, "post-like", 60)) return error("rate_limited", 429);
  try {
    const me = await requireMe();
    const { id } = await params;
    const on = (await readJson<{ on?: boolean }>(req))?.on !== false;
    const store = await getStore();
    const likeCount = await store.net.setPostLike(id, me.username, on);
    return json({ likeCount });
  } catch (err) {
    return apiError(err);
  }
}
