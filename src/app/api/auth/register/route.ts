import { apiError, error, json, rateLimited, readJson } from "@/lib/api";
import { hashPassword, setSession } from "@/lib/auth";
import { DEFAULT_SETTINGS, sanitizeSettings } from "@/lib/social";
import { getStore } from "@/services/store";
import { seedInbox } from "@/services/social/networkService";
import { validateSignup } from "../_validate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Registro: { username, displayName, email?, password, lang } → crea la cuenta e inicia sesión. */
export async function POST(req: Request) {
  if (rateLimited(req, "register", 5, 10 * 60_000)) return error("rate_limited", 429);
  const b = await readJson<Record<string, unknown>>(req);
  if (!b) return error("invalid_json");
  const v = validateSignup(b);
  if ("error" in v) return error(v.error!);
  try {
    const store = await getStore();
    const settings = sanitizeSettings({ lang: b.lang }, DEFAULT_SETTINGS);
    const me = await store.net.createAccount({
      username: v.username,
      displayName: v.displayName,
      email: v.email,
      passwordHash: await hashPassword(v.password),
      settings,
      isDemo: false,
    });
    await seedInbox(me.username, settings.lang, false);
    await setSession(me.username);
    return json({ me }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
