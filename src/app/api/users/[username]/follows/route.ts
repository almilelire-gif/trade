import { apiError, json } from "@/lib/api";
import { getStore } from "@/services/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Seguidores o seguidos: ?kind=followers|following */
export async function GET(req: Request, { params }: { params: Promise<{ username: string }> }) {
  try {
    const { username } = await params;
    const kind = new URL(req.url).searchParams.get("kind") === "following" ? "following" : "followers";
    const store = await getStore();
    return json({ users: await store.net.listFollows(decodeURIComponent(username).toLowerCase(), kind) });
  } catch (err) {
    return apiError(err);
  }
}
