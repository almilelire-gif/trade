import { json, error, rateLimited, readJson } from "@/lib/api";
import { getStore } from "@/services/store";
import { sessionUsername } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const store = await getStore();
  return json({ comments: await store.listComments(id) });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (rateLimited(req, "comment", 10)) return error("Demasiados comentarios, espera un minuto.", 429);
  const { id } = await params;
  const username = await sessionUsername();
  if (!username) return error("auth_required", 401);
  const b = await readJson<{ body?: string }>(req);
  const text = b?.body?.trim() ?? "";
  if (text.length < 1 || text.length > 500) return error("El comentario debe tener entre 1 y 500 caracteres");
  const store = await getStore();
  try {
    const comment = await store.addComment(id, username, text);
    return json({ comment }, { status: 201 });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Error", 404);
  }
}
