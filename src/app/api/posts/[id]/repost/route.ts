import { apiError, error, json, rateLimited, readJson } from "@/lib/api";
import { getStore } from "@/services/store";
import { requireMe } from "@/services/social/networkService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Repost simple: { on: boolean } */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (rateLimited(req, "post-repost", 60)) return error("rate_limited", 429);
  try {
    const me = await requireMe();
    const { id } = await params;
    const on = (await readJson<{ on?: boolean }>(req))?.on !== false;
    const store = await getStore();
    const repostCount = await store.net.setRepost(id, me.username, on);
    return json({ repostCount });
  } catch (err) {
    return apiError(err);
  }
}
