import { apiError, error, json, rateLimited, readJson } from "@/lib/api";
import { setSession, verifyPassword } from "@/lib/auth";
import { getStore } from "@/services/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Inicio de sesión: { login (usuario o email), password }. */
export async function POST(req: Request) {
  if (rateLimited(req, "login", 10, 5 * 60_000)) return error("rate_limited", 429);
  const b = await readJson<{ login?: string; password?: string }>(req);
  const login = b?.login?.trim().toLowerCase().replace(/^@/, "") ?? "";
  const password = b?.password ?? "";
  if (!login || !password) return error("invalid_credentials", 401);
  try {
    const store = await getStore();
    const auth = await store.net.findAuth(login);
    // Se verifica siempre algo para no revelar por tiempo si la cuenta existe.
    const ok = await verifyPassword(password, auth?.passwordHash ?? "scrypt$16384$AAAAAAAAAAAAAAAAAAAAAA$AAAA");
    if (!auth || !ok) return error("invalid_credentials", 401);
    const me = await store.net.getMe(auth.username);
    if (!me) return error("invalid_credentials", 401);
    await setSession(me.username);
    return json({ me });
  } catch (err) {
    return apiError(err);
  }
}
