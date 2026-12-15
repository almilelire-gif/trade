import { json, error, rateLimited, readJson } from "@/lib/api";
import { getFeed } from "@/services/feed/feedService";
import { processItem } from "@/services/nlp/pipeline";
import { getStore } from "@/services/store";
import { sessionUsername } from "@/lib/auth";
import { invalidate } from "@/services/cache/memoryCache";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const feed = await getFeed();
  return json(feed, { sMaxAge: 10, swr: 60 });
}

/** Mensaje rápido de la comunidad (máx. 280 caracteres). */
export async function POST(req: Request) {
  if (rateLimited(req, "community", 6)) return error("Demasiados mensajes, espera un minuto.", 429);
  const username = await sessionUsername();
  if (!username) return error("auth_required", 401);
  const body = await readJson<{ text?: string }>(req);
  const text = body?.text?.trim() ?? "";
  if (text.length < 3 || text.length > 280) return error("El mensaje debe tener entre 3 y 280 caracteres");
  const item = processItem({
    id: `cm_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    title: text,
    url: `/trader/${username}`,
    source: `@${username}`,
    sourceType: "community",
    publishedAt: new Date().toISOString(),
    author: `@${username}`,
  });
  if (!item) return error("Mensaje inválido");
  const store = await getStore();
  await store.ensureTrader(username);
  await store.addCommunityPost(item);
  invalidate("feed:");
  return json({ item }, { status: 201 });
}
