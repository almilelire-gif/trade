// Caché en memoria compartida por instancia (sobrevive entre invocaciones "warm"
// en Vercel). Implementa:
//  · TTL + stale-while-revalidate (sirve el dato viejo y refresca en segundo plano)
//  · deduplicación de peticiones en vuelo (nunca 2 llamadas simultáneas a la misma API)
//  · fallback al último valor bueno si la fuente falla (dato "cached")

interface Entry<T> {
  value: T;
  fetchedAt: number;
}

interface CacheState {
  entries: Map<string, Entry<unknown>>;
  inflight: Map<string, Promise<unknown>>;
}

const g = globalThis as unknown as { __pulseCache?: CacheState };
const state: CacheState = (g.__pulseCache ??= { entries: new Map(), inflight: new Map() });

export interface CachedResult<T> {
  value: T;
  ageMs: number;
  /** true si se sirvió un valor antiguo porque la fuente falló o se está refrescando. */
  stale: boolean;
}

export interface CacheOptions {
  ttlMs: number;
  /** Tiempo adicional durante el que se sirve el valor viejo mientras se refresca. */
  staleMs?: number;
}

function load<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const existing = state.inflight.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const p = loader()
    .then((value) => {
      state.entries.set(key, { value, fetchedAt: Date.now() });
      return value;
    })
    .finally(() => state.inflight.delete(key));
  state.inflight.set(key, p);
  return p;
}

export async function cached<T>(
  key: string,
  loader: () => Promise<T>,
  { ttlMs, staleMs = ttlMs * 4 }: CacheOptions,
): Promise<CachedResult<T>> {
  const entry = state.entries.get(key) as Entry<T> | undefined;
  const now = Date.now();
  if (entry) {
    const age = now - entry.fetchedAt;
    if (age < ttlMs) return { value: entry.value, ageMs: age, stale: false };
    if (age < ttlMs + staleMs) {
      // Stale-while-revalidate: refresco en segundo plano, errores silenciados.
      load(key, loader).catch(() => undefined);
      return { value: entry.value, ageMs: age, stale: true };
    }
  }
  try {
    const value = await load(key, loader);
    return { value, ageMs: 0, stale: false };
  } catch (err) {
    if (entry) return { value: entry.value, ageMs: now - entry.fetchedAt, stale: true };
    throw err;
  }
}

export function peek<T>(key: string): Entry<T> | undefined {
  return state.entries.get(key) as Entry<T> | undefined;
}

export function invalidate(prefix: string) {
  for (const k of state.entries.keys()) if (k.startsWith(prefix)) state.entries.delete(k);
}
