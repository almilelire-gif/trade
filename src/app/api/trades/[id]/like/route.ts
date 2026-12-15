import { json, error, rateLimited, readJson } from "@/lib/api";
import { getStore } from "@/services/store";
import { sessionUsername } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Marca o desmarca "Me gusta" en una operación (requiere sesión). Body: { like: boolean } */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (rateLimited(req, "like", 40)) return error("Demasiadas acciones, espera un minuto.", 429);
  const { id } = await params;
  const username = await sessionUsername();
  if (!username) return error("auth_required", 401);
  const b = await readJson<{ like?: boolean }>(req);
  const store = await getStore();
  try {
    const likeCount = await store.setLike(id, username, b?.like !== false);
    return json({ likeCount });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Error", 404);
  }
}
