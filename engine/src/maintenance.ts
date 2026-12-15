// Limpieza periódica: registros de consultas (14 días) y noticias antiguas (90 días).
import { pool } from "./db";
import { log } from "./log";

export async function cleanup() {
  const f = await pool.query("DELETE FROM source_fetches WHERE fetched_at < now() - interval '14 days'");
  const a = await pool.query("DELETE FROM articles WHERE first_seen_at < now() - interval '90 days'");
  const r = await pool.query("UPDATE articles SET raw = NULL WHERE raw IS NOT NULL AND first_seen_at < now() - interval '30 days'");
  log.info("limpieza", { fetches: f.rowCount, articles: a.rowCount, rawCleared: r.rowCount });
}

export function startMaintenance() {
  setInterval(() => void cleanup().catch((err) => log.error("limpieza fallida", { err: (err as Error).message })), 6 * 3600_000);
}
