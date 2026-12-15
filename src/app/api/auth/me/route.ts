import { apiError, json } from "@/lib/api";
import { clearSession, sessionUsername } from "@/lib/auth";
import { getStore, storeInfo } from "@/services/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Sesión actual + mensajes sin leer. */
export async function GET() {
  try {
    const username = await sessionUsername();
    const store = await getStore();
    const me = username ? await store.net.getMe(username) : null;
    if (username && !me) await clearSession();
    const unread = me ? await store.net.unreadCount(me.username) : 0;
    return json({ me, unread, storage: storeInfo().mode });
  } catch (err) {
    return apiError(err);
  }
}
