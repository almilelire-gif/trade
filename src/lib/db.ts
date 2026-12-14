// Prisma singleton con arranque resiliente: si DATABASE_URL no existe, devuelve
// null y la app usa el almacén en memoria (el primer deploy nunca da error 500).
import type { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { __prisma?: PrismaClient | null };

export function hasDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  return !!url && /^postgres(ql)?:\/\//.test(url);
}

export async function getPrisma(): Promise<PrismaClient | null> {
  if (!hasDatabaseUrl()) return null;
  if (g.__prisma !== undefined) return g.__prisma;
  try {
    const { PrismaClient } = await import("@prisma/client");
    g.__prisma = new PrismaClient({ log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"] });
  } catch (err) {
    console.error("[db] No se pudo inicializar Prisma, usando memoria:", err);
    g.__prisma = null;
  }
  return g.__prisma;
}
