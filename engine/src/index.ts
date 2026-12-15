// Punto de entrada del motor de noticias de Inversum.
import { config } from "./config";
import { migrate, pool, syncCatalog, waitForDb } from "./db";
import { log } from "./log";
import { startApi } from "./api";
import { startMaintenance } from "./maintenance";
import { loadSources, startScheduler, stopScheduler } from "./scheduler";
import { notifyAdmin, telegramEnabled } from "./telegram";

async function main() {
  log.info("arrancando motor", { concurrency: config.maxConcurrency, telegram: telegramEnabled(), secContact: Boolean(config.secContact) });
  await waitForDb();
  await migrate();
  await syncCatalog();
  await loadSources();
  startScheduler();
  startApi();
  startMaintenance();
  const { rows } = await pool.query<{ n: number }>("SELECT count(*)::int AS n FROM sources WHERE enabled");
  void notifyAdmin(`🟢 <b>Motor de noticias de Inversum en marcha</b>\nVigilando ${rows[0]?.n ?? 0} fuentes.`);
}

async function shutdown(signal: string) {
  log.info("parando", { signal });
  stopScheduler();
  await Promise.race([pool.end(), new Promise((r) => setTimeout(r, 5000))]);
  process.exit(0);
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("unhandledRejection", (err) => log.error("promesa rechazada sin capturar", { err: String(err) }));

main().catch((err) => {
  log.error("no se pudo arrancar", { err: (err as Error).stack ?? String(err) });
  process.exit(1);
});
