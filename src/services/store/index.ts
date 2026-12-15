// Selector resiliente de almacén:
//  · Sin DATABASE_URL            → memoria (sembrada).
//  · Con DATABASE_URL y tablas   → PostgreSQL (auto-siembra si está vacía).
//  · Con DATABASE_URL pero error → memoria + aviso (nunca error 500).
import { getPrisma, hasDatabaseUrl } from "@/lib/db";
import { getQuotesMap } from "../market/marketService";
import { MemoryStore } from "./memoryStore";
import { PrismaStore } from "./prismaStore";
import { seedDatabase, seedNetwork } from "./seedDatabase";
import type { DataStore } from "./types";

export type { DataStore } from "./types";
export { USERNAME_RE } from "./types";

interface StoreState {
  store?: DataStore;
  pending?: Promise<DataStore>;
  checkedAt?: number;
  degradedReason?: string;
  memory?: MemoryStore;
}

const g = globalThis as unknown as { __pulseStore?: StoreState };
const st: StoreState = (g.__pulseStore ??= {});
const RECHECK_MS = 60_000;

async function memory(): Promise<MemoryStore> {
  if (!st.memory) st.memory = MemoryStore.create(await getQuotesMap());
  return st.memory;
}

async function resolve(): Promise<DataStore> {
  if (!hasDatabaseUrl()) {
    st.degradedReason = undefined;
    return memory();
  }
  try {
    const db = await getPrisma();
    if (!db) throw new Error("Prisma no disponible");
    const users = await db.user.count();
    if (users === 0) await seedDatabase(db, await getQuotesMap());
    // Comprueba que existen las tablas de la red social (npm run db:push) y siémbralas si están vacías.
    if ((await db.post.count()) === 0) await seedNetwork(db, await getQuotesMap());
    st.degradedReason = undefined;
    return new PrismaStore(db);
  } catch (err) {
    const msg = err instanceof Error ? err.message.split("\n").slice(-1)[0] : String(err);
    st.degradedReason = `Base de datos no disponible (${msg}). Usando memoria. ¿Ejecutaste "npm run db:push"?`;
    console.warn("[store]", st.degradedReason);
    return memory();
  }
}

export async function getStore(): Promise<DataStore> {
  const fresh = st.store && st.checkedAt && Date.now() - st.checkedAt < RECHECK_MS;
  // Si ya funciona Postgres no se vuelve a comprobar; en modo degradado se reintenta cada minuto.
  if (st.store && (fresh || (st.store.mode === "postgres"))) return st.store;
  if (!st.pending) {
    st.pending = resolve()
      .then((s) => {
        st.store = s;
        st.checkedAt = Date.now();
        return s;
      })
      .finally(() => {
        st.pending = undefined;
      });
  }
  return st.pending;
}

export function storeInfo() {
  return { mode: st.store?.mode ?? (hasDatabaseUrl() ? "postgres" : "memory"), degradedReason: st.degradedReason };
}
