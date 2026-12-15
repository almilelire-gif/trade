import { json, error, rateLimited, readJson } from "@/lib/api";
import { ASSET_MAP } from "@/lib/assets";
import type { TradeHorizon, TradeSide, TradeStatus } from "@/lib/types";
import { getQuote } from "@/services/market/marketService";
import { getStore } from "@/services/store";
import { currentMe } from "@/services/social/networkService";
import { invalidateSocial, listTradeViews } from "@/services/social/socialService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const status = sp.get("status") as TradeStatus | null;
  const usernames = sp.get("usernames")?.split(",").filter(Boolean);
  const trades = await listTradeViews({
    username: sp.get("username") ?? undefined,
    usernames: usernames?.length ? usernames : undefined,
    symbol: sp.get("symbol")?.toUpperCase() ?? undefined,
    status: status === "OPEN" || status === "CLOSED" ? status : undefined,
    limit: Math.min(Number(sp.get("limit") ?? 60) || 60, 500),
  });
  // Feed de actividad: ordena por el último evento (apertura o cierre).
  trades.sort((a, b) => (b.closedAt ?? b.openedAt).localeCompare(a.closedAt ?? a.openedAt));
  return json({ trades }, { sMaxAge: 3, swr: 20 });
}

interface Body {
  symbol?: string;
  side?: TradeSide;
  allocationPct?: number;
  thesis?: string;
  horizon?: TradeHorizon;
  /** Texto opcional para la publicación que acompaña a la operación. */
  comment?: string;
}

/**
 * Publica una operación. El precio de entrada lo fija el SERVIDOR con el precio
 * de mercado actual (paper trading verificado): el usuario no puede inventarlo.
 * Requiere sesión. Además crea una publicación en el feed con la tarjeta de la operación.
 */
export async function POST(req: Request) {
  if (rateLimited(req, "trade", 8)) return error("Demasiadas operaciones, espera un minuto.", 429);
  const me = await currentMe();
  if (!me) return error("auth_required", 401);
  const b = await readJson<Body>(req);
  if (!b) return error("JSON inválido");
  const username = me.username;
  const symbol = b.symbol?.toUpperCase() ?? "";
  const thesis = (b.thesis ?? "").trim();
  if (!ASSET_MAP[symbol]) return error("Activo no soportado");
  if (b.side !== "BUY" && b.side !== "SELL") return error("Lado inválido");
  if (!["INTRADAY", "SWING", "LONG_TERM"].includes(b.horizon ?? "")) return error("Horizonte inválido");
  const alloc = Number(b.allocationPct);
  if (!Number.isFinite(alloc) || alloc <= 0 || alloc > 100) return error("El % de cartera debe estar entre 0 y 100");
  if (thesis.length < 5 || thesis.length > 280) return error("La tesis debe tener entre 5 y 280 caracteres");

  const quote = await getQuote(symbol);
  if (!quote) return error("Sin precio disponible", 503);
  const store = await getStore();
  const trade = await store.createTrade({
    username,
    symbol,
    side: b.side,
    entryPrice: quote.price,
    allocationPct: Math.round(alloc * 10) / 10,
    thesis,
    horizon: b.horizon as TradeHorizon,
  });
  const comment = (b.comment ?? "").trim().slice(0, 500);
  const post = await store.net.createPost({ author: username, body: comment, attachment: { kind: "trade", tradeId: trade.id } }).catch(() => null);
  invalidateSocial();
  return json({ trade, postId: post?.id ?? null, priceQuality: quote.quality }, { status: 201 });
}
