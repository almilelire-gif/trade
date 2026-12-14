import { json, error, rateLimited, readJson } from "@/lib/api";
import { getStore, USERNAME_RE } from "@/services/store";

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
  const b = await readJson<{ username?: string; body?: string }>(req);
  const username = b?.username?.trim().toLowerCase() ?? "";
  const text = b?.body?.trim() ?? "";
  if (!USERNAME_RE.test(username)) return error("Usuario inválido");
  if (text.length < 1 || text.length > 500) return error("El comentario debe tener entre 1 y 500 caracteres");
  const store = await getStore();
  try {
    const comment = await store.addComment(id, username, text);
    return json({ comment }, { status: 201 });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Error", 404);
  }
}
