import { json } from "@/lib/api";
import { getLeaderboard } from "@/services/social/socialService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const traders = await getLeaderboard();
  return json({ traders }, { sMaxAge: 10, swr: 60 });
}
