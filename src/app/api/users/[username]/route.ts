import { apiError, error, json } from "@/lib/api";
import { sessionUsername } from "@/lib/auth";
import { getStore } from "@/services/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ username: string }> }) {
  try {
    const { username } = await params;
    const store = await getStore();
    const profile = await store.net.getProfile(decodeURIComponent(username).toLowerCase(), (await sessionUsername()) ?? undefined);
    return profile ? json({ profile }) : error("user_not_found", 404);
  } catch (err) {
    return apiError(err);
  }
}
