import { json, error } from "@/lib/api";
import { sessionUsername } from "@/lib/auth";
import { getQuote } from "@/services/market/marketService";
import { getStore } from "@/services/store";
import { invalidateSocial } from "@/services/social/socialService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Cierra una operación propia al precio de mercado actual. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const username = await sessionUsername();
  if (!username) return error("auth_required", 401);
  const store = await getStore();
  const trade = await store.getTrade(id);
  if (!trade) return error("Operación no encontrada", 404);
  if (trade.username !== username) return error("Solo el autor puede cerrar la operación", 403);
  const quote = await getQuote(trade.symbol);
  if (!quote) return error("Sin precio disponible", 503);
  try {
    const closed = await store.closeTrade(id, quote.price);
    invalidateSocial();
    return json({ trade: closed });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Error al cerrar", 409);
  }
}
