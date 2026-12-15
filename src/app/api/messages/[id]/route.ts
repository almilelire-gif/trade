import { apiError, error, json, rateLimited, readJson } from "@/lib/api";
import { MESSAGE_MAX, parseAttachment } from "@/lib/social";
import { getStore } from "@/services/store";
import { hydratePosts, NetworkError, requireMe } from "@/services/social/networkService";
import type { PostView } from "@/lib/social";
import type { TradeView } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Mensajes de una conversación (marca como leída). Resuelve las tarjetas compartidas. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const me = await requireMe();
    const { id } = await params;
    const store = await getStore();
    const data = await store.net.getConversation(id, me.username);
    if (!data) throw new NetworkError("conversation_not_found", 404);
    await store.net.markRead(id, me.username);

    // Tarjetas: operaciones (con P&L actual) y publicaciones compartidas.
    const postIds = new Set<string>();
    const tradeIds = new Set<string>();
    for (const m of data.messages) {
      if (m.attachment?.kind === "post") postIds.add(m.attachment.postId);
      if (m.attachment?.kind === "trade") tradeIds.add(m.attachment.tradeId);
    }
    const posts: Record<string, PostView> = {};
    for (const pid of postIds) {
      const p = await store.net.getPost(pid, me.username);
      if (p) posts[pid] = p;
    }
    const fake: PostView[] = [...tradeIds].map((tradeId) => ({ id: tradeId, attachment: { kind: "trade", tradeId } }) as PostView);
    const hydrated = await hydratePosts([...Object.values(posts), ...fake]);
    const trades: Record<string, TradeView> = {};
    for (const p of hydrated) if (p.trade) trades[p.trade.id] = p.trade;
    for (const p of hydrated) if (posts[p.id]) posts[p.id] = p;
    return json({ ...data, conversation: { ...data.conversation, unread: 0 }, posts, trades });
  } catch (err) {
    return apiError(err);
  }
}

/** Enviar mensaje: { body, attachment? } */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (rateLimited(req, "dm-send", 40)) return error("rate_limited", 429);
  try {
    const me = await requireMe();
    const { id } = await params;
    const b = await readJson<{ body?: string; attachment?: unknown }>(req);
    const body = (b?.body ?? "").trim();
    const attachment = b?.attachment ? parseAttachment(b.attachment, true) : null;
    if (b?.attachment && !attachment) return error("invalid_attachment");
    if (body.length > MESSAGE_MAX) return error("message_too_long");
    if (!body && !attachment) return error("message_empty");
    const store = await getStore();
    const message = await store.net.sendMessage(id, me.username, body, attachment);
    return json({ message }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
