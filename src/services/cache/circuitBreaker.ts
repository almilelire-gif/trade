// Circuit breaker por proveedor: tras N fallos seguidos se "abre" durante un
// tiempo y deja de llamar a esa API (protege rate-limits y latencia).

interface BreakerState {
  failures: number;
  openUntil: number;
  lastError?: string;
}

const g = globalThis as unknown as { __pulseBreakers?: Map<string, BreakerState> };
const breakers: Map<string, BreakerState> = (g.__pulseBreakers ??= new Map());

const THRESHOLD = 3;
const COOLDOWN_MS = 5 * 60_000;

export function isOpen(id: string): boolean {
  const b = breakers.get(id);
  return !!b && b.openUntil > Date.now();
}

export function recordSuccess(id: string) {
  breakers.set(id, { failures: 0, openUntil: 0 });
}

export function recordFailure(id: string, err: unknown) {
  const b = breakers.get(id) ?? { failures: 0, openUntil: 0 };
  b.failures += 1;
  b.lastError = err instanceof Error ? err.message : String(err);
  if (b.failures >= THRESHOLD) b.openUntil = Date.now() + COOLDOWN_MS;
  breakers.set(id, b);
}

export function breakerInfo(id: string) {
  return breakers.get(id);
}

/** Ejecuta fn protegido por el breaker. Lanza si el circuito está abierto. */
export async function guarded<T>(id: string, fn: () => Promise<T>): Promise<T> {
  if (isOpen(id)) throw new Error(`${id}: circuito abierto (enfriando tras fallos)`);
  try {
    const r = await fn();
    recordSuccess(id);
    return r;
  } catch (err) {
    recordFailure(id, err);
    throw err;
  }
}
