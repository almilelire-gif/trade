// Worker/Cron: refresca todas las fuentes en segundo plano y persiste en BD.
// Vercel Cron envía `Authorization: Bearer <CRON_SECRET>` automáticamente.
import { json, error } from "@/lib/api";
import { invalidate } from "@/services/cache/memoryCache";
import { getMarketSnapshot } from "@/services/market/marketService";
import { getFeed } from "@/services/feed/feedService";
import { getStore, storeInfo } from "@/services/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

async function handle(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    const qs = new URL(req.url).searchParams.get("secret");
    if (auth !== `Bearer ${secret}` && qs !== secret) return error("No autorizado", 401);
  }
  const started = Date.now();
  invalidate("market:");
  invalidate("feed:");
  const [market, feed] = await Promise.all([getMarketSnapshot(), getFeed()]);
  const store = await getStore();
  let persisted = { snapshots: 0, feedItems: 0 };
  if (store.mode === "postgres") {
    const live = feed.items.filter((i) => i.quality === "live" && i.sourceType !== "community");
    await store.saveFeedItems(live);
    await store.saveSnapshots(market.quotes);
    persisted = { snapshots: market.quotes.length, feedItems: live.length };
  }
  return json({
    ok: true,
    tookMs: Date.now() - started,
    store: storeInfo(),
    market: { quotes: market.quotes.length, sources: market.sources },
    feed: { items: feed.items.length, sources: feed.sources },
    persisted,
  });
}

export const GET = handle;
export const POST = handle;
