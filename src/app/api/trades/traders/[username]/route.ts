import { json, error } from "@/lib/api";
import { getTraderProfile } from "@/services/social/socialService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const profile = await getTraderProfile(decodeURIComponent(username).toLowerCase());
  if (!profile) return error("Inversor no encontrado", 404);
  return json(profile, { sMaxAge: 5, swr: 30 });
}
