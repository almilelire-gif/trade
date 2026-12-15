import { createAvatar } from "@dicebear/core";
import * as notionists from "@dicebear/notionists";
import { cn } from "@/lib/utils";
import { avatarSeedFor } from "@/lib/avatars";

/** Fondos pastel apagados: se leen bien sobre el tema oscuro sin chillar. */
const BACKGROUNDS = ["c9d3f5", "b9d4f0", "b4e3d0", "f0dfb0", "f2c4c4", "d6cff2", "efcfe0", "bfe0ef", "f3d2b5", "d7e9bf"];

const cache = new Map<string, string>();

/** Retrato ilustrado determinista: el mismo usuario siempre tiene la misma cara. Se genera en local, sin red. */
function portraitFor(seed: string): string {
  let uri = cache.get(seed);
  if (!uri) {
    uri = createAvatar(notionists, { seed, backgroundColor: BACKGROUNDS, backgroundType: ["solid"] }).toDataUri();
    cache.set(seed, uri);
  }
  return uri;
}

/**
 * Foto de perfil de un inversor: ilustración generada a partir del nombre de usuario.
 * `color` se conserva en la API (lo guarda cada perfil) pero ya no se usa.
 */
export function Avatar({ name, seed: forced, size = 28, className }: { name: string; seed?: string; color?: string; size?: number; className?: string; plain?: boolean }) {
  const username = name.replace(/^@/, "").toLowerCase() || "?";
  const seed = forced ?? avatarSeedFor(username);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={portraitFor(seed)}
      alt=""
      width={size}
      height={size}
      draggable={false}
      className={cn("inline-block shrink-0 select-none rounded-full bg-hover object-cover", className)}
      style={{ width: size, height: size }}
      aria-hidden
    />
  );
}
