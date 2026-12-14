import { json } from "@/lib/api";
import { getMarketSnapshot } from "@/services/market/marketService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const snap = await getMarketSnapshot();
  return json(snap, { sMaxAge: 5, swr: 30 });
}
