// Crea/actualiza las tablas en PostgreSQL a partir de prisma/schema.prisma.
//  · Usa la conexión DIRECTA si existe (DIRECT_URL, o las variables que crean
//    las integraciones de Neon/Supabase en Vercel); el pooler no admite DDL.
//  · Nunca borra datos: si un cambio lo exigiera, Prisma se detiene y avisa.
//  · Con --optional (lo usa el build de Vercel) no falla si no hay base de datos
//    o si no se puede conectar: la app sigue funcionando con el almacén en memoria.
import { spawn } from "node:child_process";

const optional = process.argv.includes("--optional");
const pooled = process.env.DATABASE_URL;
const direct =
  process.env.DIRECT_URL ||
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  pooled;

if (process.env.SKIP_DB_PUSH === "1") {
  console.log("[db-push] SKIP_DB_PUSH=1: no se sincroniza el esquema.");
  process.exit(0);
}
if (!direct || !/^postgres(ql)?:\/\//.test(direct)) {
  console.log("[db-push] Sin DATABASE_URL: se omite (la app usará el almacén en memoria).");
  process.exit(optional ? 0 : 1);
}

const child = spawn("npx", ["prisma", "db", "push", "--skip-generate"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: direct },
  shell: process.platform === "win32",
});
const timer = setTimeout(() => {
  console.warn("[db-push] Tiempo de espera agotado (120 s).");
  child.kill("SIGTERM");
}, 120_000);
child.on("exit", (code) => {
  clearTimeout(timer);
  if (code === 0) {
    console.log("[db-push] Esquema sincronizado.");
    process.exit(0);
  }
  const msg = `[db-push] No se pudo sincronizar el esquema (código ${code}).`;
  if (optional) {
    console.warn(`${msg} Continúo con el build; revisa DIRECT_URL o ejecuta "npm run db:push".`);
    process.exit(0);
  }
  console.error(msg);
  process.exit(code ?? 1);
});
