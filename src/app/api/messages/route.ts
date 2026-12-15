import { apiError, error, json, rateLimited, readJson } from "@/lib/api";
import { getStore } from "@/services/store";
import { NetworkError, requireMe } from "@/services/social/networkService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Bandeja de entrada: conversaciones + total sin leer. */
export async function GET() {
  try {
    const me = await requireMe();
    const store = await getStore();
    const conversations = await store.net.listConversations(me.username);
    return json({ conversations, unread: conversations.reduce((n, c) => n + c.unread, 0) });
  } catch (err) {
    return apiError(err);
  }
}

/** Abre (o recupera) un chat con otro usuario: { to: username } → { id } */
export async function POST(req: Request) {
  if (rateLimited(req, "dm-open", 20)) return error("rate_limited", 429);
  try {
    const me = await requireMe();
    const to = (await readJson<{ to?: string }>(req))?.to?.trim().toLowerCase().replace(/^@/, "") ?? "";
    if (!to || to === me.username) return error("invalid_recipient");
    const store = await getStore();
    const profile = await store.net.getProfile(to, me.username);
    if (!profile) throw new NetworkError("user_not_found", 404);
    if (!profile.canMessage) {
      // Si ya existe la conversación se puede seguir usando aunque cambie la privacidad.
      const existing = (await store.net.listConversations(me.username)).find((c) => c.other.username === to);
      if (!existing) throw new NetworkError("dm_not_allowed", 403);
      return json({ id: existing.id });
    }
    return json({ id: await store.net.openConversation(me.username, to) });
  } catch (err) {
    return apiError(err);
  }
}
