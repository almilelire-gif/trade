import { apiError, error, json, rateLimited, readJson } from "@/lib/api";
import { getStore } from "@/services/store";
import { requireMe } from "@/services/social/networkService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Guardar: { on: boolean } */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (rateLimited(req, "post-save", 60)) return error("rate_limited", 429);
  try {
    const me = await requireMe();
    const { id } = await params;
    const on = (await readJson<{ on?: boolean }>(req))?.on !== false;
    const store = await getStore();
    await store.net.setBookmark(id, me.username, on);
    return json({ saved: on });
  } catch (err) {
    return apiError(err);
  }
}
