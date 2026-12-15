import { apiError, json } from "@/lib/api";
import { getStore } from "@/services/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Búsqueda de usuarios: ?q=texto */
export async function GET(req: Request) {
  try {
    const q = (new URL(req.url).searchParams.get("q") ?? "").trim().replace(/^@/, "").slice(0, 40);
    const store = await getStore();
    return json({ users: await store.net.searchUsers(q, 20) });
  } catch (err) {
    return apiError(err);
  }
}
