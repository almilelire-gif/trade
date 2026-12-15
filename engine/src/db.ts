// Conexión a PostgreSQL, migraciones y sincronización del catálogo de fuentes.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import { config } from "./config";
import { CATALOG } from "./catalog";
import { log } from "./log";

export const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 10 });

pool.on("error", (err) => log.error("postgres: error en conexión inactiva", { err: err.message }));

export async function waitForDb(timeoutMs = 60_000) {
  const start = Date.now();
  for (;;) {
    try {
      await pool.query("SELECT 1");
      return;
    } catch (err) {
      if (Date.now() - start > timeoutMs) throw err;
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

export async function migrate(dir = path.join(__dirname, "..", "migrations")) {
  await pool.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const done = new Set((await pool.query<{ name: string }>("SELECT name FROM schema_migrations")).rows.map((r) => r.name));
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = await readFile(path.join(dir, f), "utf8");
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [f]);
      await client.query("COMMIT");
      log.info("migración aplicada", { file: f });
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
}

/** Inserta fuentes nuevas, actualiza las existentes y desactiva las que se quitaron del catálogo. */
export async function syncCatalog() {
  const ids = CATALOG.map((s) => s.id);
  for (const s of CATALOG) {
    await pool.query(
      `INSERT INTO sources (id, label, url, source_type, tier, min_interval_s, max_interval_s, enabled, origin)
       VALUES ($1,$2,$3,$4,$5,$6,$7,true,'catalog')
       ON CONFLICT (id) DO UPDATE SET
         label = EXCLUDED.label,
         source_type = EXCLUDED.source_type,
         tier = EXCLUDED.tier,
         min_interval_s = EXCLUDED.min_interval_s,
         max_interval_s = EXCLUDED.max_interval_s,
         enabled = true,
         origin = 'catalog',
         etag = CASE WHEN sources.url = EXCLUDED.url THEN sources.etag ELSE NULL END,
         last_modified = CASE WHEN sources.url = EXCLUDED.url THEN sources.last_modified ELSE NULL END,
         url = EXCLUDED.url,
         updated_at = now()`,
      [s.id, s.label, s.url, s.sourceType, s.tier, s.min, s.max],
    );
  }
  // Solo se desactivan las que venían del catálogo; las añadidas a mano en la BD se respetan.
  await pool.query("UPDATE sources SET enabled = false, updated_at = now() WHERE origin = 'catalog' AND NOT (id = ANY($1))", [ids]);
}
