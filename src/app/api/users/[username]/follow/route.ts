import { apiError, error, json, rateLimited, readJson } from "@/lib/api";
import { getStore } from "@/services/store";
import { requireMe } from "@/services/social/networkService";
import { invalidateSocial } from "@/services/social/socialService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Seguir / dejar de seguir: { follow: boolean } */
export async function POST(req: Request, { params }: { params: Promise<{ username: string }> }) {
  if (rateLimited(req, "follow", 60)) return error("rate_limited", 429);
  try {
    const me = await requireMe();
    const { username } = await params;
    const b = await readJson<{ follow?: boolean }>(req);
    const store = await getStore();
    const followers = await store.net.setFollow(me.username, decodeURIComponent(username).toLowerCase(), b?.follow !== false);
    invalidateSocial();
    return json({ followers });
  } catch (err) {
    return apiError(err);
  }
}
