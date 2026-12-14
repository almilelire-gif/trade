import { json, error } from "@/lib/api";
import { ASSET_MAP } from "@/lib/assets";
import { getQuote } from "@/services/market/marketService";
import { fetchAlphaVantageQuote } from "@/services/providers/alphaVantageProvider";
import { mergeQuote } from "@/services/market/marketService";
import { listTradeViews } from "@/services/social/socialService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ symbol: string }> }) {
  const { symbol: raw } = await params;
  const symbol = decodeURIComponent(raw).toUpperCase();
  if (!ASSET_MAP[symbol]) return error("Activo no encontrado", 404);
  let quote = await getQuote(symbol);
  if (quote && quote.quality === "simulated") {
    const av = await fetchAlphaVantageQuote(symbol);
    if (av) quote = mergeQuote(quote, [{ patch: av, staleTooLong: false }]);
  }
  const trades = await listTradeViews({ symbol, limit: 200 });
  const holders = trades.filter((t) => t.status === "OPEN");
  const recent = trades.slice(0, 8);
  return json({ quote, holders, recent }, { sMaxAge: 5, swr: 30 });
}
