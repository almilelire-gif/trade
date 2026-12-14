import { json, error, rateLimited, readJson } from "@/lib/api";
import { getStore, USERNAME_RE } from "@/services/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Marca o desmarca "Me gusta" en una operación. Body: { username, like: boolean } */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (rateLimited(req, "like", 40)) return error("Demasiadas acciones, espera un minuto.", 429);
  const { id } = await params;
  const b = await readJson<{ username?: string; like?: boolean }>(req);
  const username = b?.username?.trim().toLowerCase() ?? "";
  if (!USERNAME_RE.test(username)) return error("Usuario inválido");
  const store = await getStore();
  try {
    const likeCount = await store.setLike(id, username, b?.like !== false);
    return json({ likeCount });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Error", 404);
  }
}
