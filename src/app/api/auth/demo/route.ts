import { randomBytes } from "node:crypto";
import { apiError, error, json, rateLimited, readJson } from "@/lib/api";
import { setSession } from "@/lib/auth";
import { DEFAULT_SETTINGS, sanitizeSettings } from "@/lib/social";
import { getStore } from "@/services/store";
import { seedInbox } from "@/services/social/networkService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Modo demo: crea una cuenta temporal sin contraseña (demo_xxxxx) con chats de
 * ejemplo y abre sesión. Sirve para probar todo sin registrarse.
 */
export async function POST(req: Request) {
  if (rateLimited(req, "demo", 5, 10 * 60_000)) return error("rate_limited", 429);
  const b = await readJson<{ lang?: string }>(req);
  const settings = sanitizeSettings({ lang: b?.lang }, DEFAULT_SETTINGS);
  try {
    const store = await getStore();
    const username = `demo_${randomBytes(4).toString("hex").slice(0, 6)}`;
    const me = await store.net.createAccount({
      username,
      displayName: settings.lang === "en" ? "Demo investor" : "Inversor demo",
      email: null,
      passwordHash: null,
      settings,
      isDemo: true,
    });
    await Promise.all(["lucia_value", "satoshi_swing", "macro_marta", "growth_gaby"].map((u) => store.net.setFollow(username, u, true).catch(() => undefined)));
    await seedInbox(username, settings.lang, true);
    await setSession(username);
    return json({ me: (await store.net.getMe(username)) ?? me }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
