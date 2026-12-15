// Registro en cliente de la ilustración elegida por cada usuario (avatarSeed), para
// que cualquier <Avatar name="usuario" /> muestre su foto aunque solo conozca el nombre.
const seeds = new Map<string, string>();

export function registerAvatar(username: string, seed: string | null | undefined) {
  if (seed && seed !== username) seeds.set(username, seed);
  else seeds.delete(username);
}

export function registerUsers(users: ({ username: string; avatarSeed?: string | null } | null | undefined)[]) {
  for (const u of users) if (u) registerAvatar(u.username, u.avatarSeed);
}

export function avatarSeedFor(username: string): string {
  return seeds.get(username) ?? username;
}

/** Variantes para elegir foto de perfil en Ajustes. */
export function avatarChoices(username: string, n = 12): string[] {
  return Array.from({ length: n }, (_, i) => (i === 0 ? username : `${username}-${i}`));
}
