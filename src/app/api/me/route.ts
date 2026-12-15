import { apiError, error, json, readJson } from "@/lib/api";
import { sanitizeSettings } from "@/lib/social";
import type { TraderStyle } from "@/lib/types";
import { getStore } from "@/services/store";
import { requireMe } from "@/services/social/networkService";
import type { ProfilePatch } from "@/services/store/networkTypes";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const STYLES: TraderStyle[] = ["DAY_TRADER", "SWING", "VALUE", "CRYPTO"];

/** Actualiza perfil y ajustes de la cuenta actual. */
export async function PATCH(req: Request) {
  try {
    const me = await requireMe();
    const b = await readJson<Record<string, unknown>>(req);
    if (!b) return error("invalid_json");
    const patch: ProfilePatch = {};
    if (typeof b.displayName === "string") {
      const v = b.displayName.trim();
      if (v.length < 1 || v.length > 40) return error("invalid_display_name");
      patch.displayName = v;
    }
    if (typeof b.bio === "string") {
      if (b.bio.length > 160) return error("bio_too_long");
      patch.bio = b.bio.trim();
    }
    if (typeof b.style === "string" && STYLES.includes(b.style as TraderStyle)) patch.style = b.style as TraderStyle;
    if (typeof b.avatarSeed === "string" && /^[\w-]{1,40}$/.test(b.avatarSeed)) patch.avatarSeed = b.avatarSeed;
    if (b.settings && typeof b.settings === "object") patch.settings = sanitizeSettings(b.settings, me.settings);
    const store = await getStore();
    return json({ me: await store.net.updateMe(me.username, patch) });
  } catch (err) {
    return apiError(err);
  }
}
