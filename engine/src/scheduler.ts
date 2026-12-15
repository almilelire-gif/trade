// Planificador: consulta cada fuente con frecuencia adaptativa.
// - Si una fuente trae novedades, se consulta más a menudo (hasta su mínimo).
// - Si no, se espacia poco a poco (hasta su máximo).
// - Si falla, se espera cada vez más; si la fuente nos limita (403/429), se respeta y se espera 1 h.
import { config } from "./config";
import { pool } from "./db";
import { politeFetch } from "./fetcher";
import { log } from "./log";
import { normalize, type NormalizedArticle } from "./normalize";
import { parseFeed } from "./parse";
import { escapeHtml, notifyAdmin } from "./telegram";

interface SourceRow {
  id: string;
  label: string;
  url: string;
  source_type: string;
  tier: string;
  min_interval_s: number;
  max_interval_s: number;
  etag: string | null;
  last_modified: string | null;
  last_ok_at: Date | null;
  consecutive_failures: number;
}

interface State {
  intervalS: number;
  nextAt: number;
  running: boolean;
  alerted: boolean;
}

const state = new Map<string, State>();
let sources: SourceRow[] = [];
let running = 0;
let lastIngestAt: Date | null = null;
const startedAt = Date.now();

export function schedulerStats() {
  return { running, lastIngestAt, uptimeS: Math.round((Date.now() - startedAt) / 1000), sources: sources.length };
}

export async function loadSources() {
  const { rows } = await pool.query<SourceRow>(
    "SELECT id, label, url, source_type, tier, min_interval_s, max_interval_s, etag, last_modified, last_ok_at, consecutive_failures FROM sources WHERE enabled ORDER BY tier, id",
  );
  sources = config.onlySources.length ? rows.filter((r) => config.onlySources.includes(r.id)) : rows;
  const now = Date.now();
  sources.forEach((s, i) => {
    if (!state.has(s.id)) {
      // Arranque escalonado para no lanzar todas las peticiones a la vez.
      state.set(s.id, { intervalS: s.min_interval_s, nextAt: now + i * 400, running: false, alerted: s.consecutive_failures >= config.failureAlertThreshold });
    }
  });
}

const BACKFILL_AGE_MS = 6 * 3600_000;

async function store(source: SourceRow, items: NormalizedArticle[], firstRead: boolean): Promise<number> {
  if (!items.length) return 0;
  const now = new Date();
  const COLS = 20;
  const values: unknown[] = [];
  const tuples: string[] = [];
  items.forEach((it, i) => {
    const old = it.publishedAtRaw ? now.getTime() - new Date(it.publishedAtRaw).getTime() > BACKFILL_AGE_MS : false;
    values.push(
      it.id, source.id, it.source, source.source_type, source.tier,
      it.title, it.summary, it.url, it.canonicalUrl, it.author ?? null,
      it.category, it.tickers, it.tags, it.sentiment, it.sentimentScore,
      it.impact, it.publishedAtRaw, firstRead || old, JSON.stringify(it.raw), now,
    );
    const b = i * COLS;
    tuples.push(`(${Array.from({ length: COLS }, (_, k) => `$${b + k + 1}`).join(",")})`);
  });
  const res = await pool.query(
    `INSERT INTO articles (id, source_id, source_label, source_type, tier, title, summary, url, canonical_url, author, category, tickers, tags, sentiment, sentiment_score, impact, published_at, backfill, raw, first_seen_at)
     VALUES ${tuples.join(",")}
     ON CONFLICT (id) DO NOTHING
     RETURNING id`,
    values,
  );
  return res.rowCount ?? 0;
}

async function poll(source: SourceRow, st: State) {
  st.running = true;
  running++;
  const started = Date.now();
  let status: number | null = null;
  let itemsCount = 0;
  let newCount = 0;
  let error: string | null = null;
  try {
    const res = await politeFetch(source.url, { etag: source.etag, lastModified: source.last_modified });
    status = res.status;
    if (res.status === 403 || res.status === 401 || res.status === 429) {
      throw Object.assign(new Error(`HTTP ${res.status}: la fuente limita o bloquea el acceso`), { rateLimited: true });
    }
    if (!res.notModified && (res.status < 200 || res.status >= 300)) throw new Error(`HTTP ${res.status}`);
    if (!res.notModified) {
      const entries = await parseFeed(res.body, source.id);
      itemsCount = entries.length;
      const normalized = entries.map((e) => normalize(e, source)).filter((x): x is NormalizedArticle => x !== null);
      // Quitar repetidos dentro del mismo feed antes de insertar.
      const unique = [...new Map(normalized.map((n) => [n.id, n])).values()];
      newCount = await store(source, unique, source.last_ok_at === null);
    }
    const wasFailing = source.consecutive_failures >= config.failureAlertThreshold;
    await pool.query(
      "UPDATE sources SET etag = $2, last_modified = $3, last_ok_at = now(), consecutive_failures = 0, updated_at = now() WHERE id = $1",
      [source.id, res.etag ?? source.etag, res.lastModified ?? source.last_modified],
    );
    source.etag = res.etag ?? source.etag;
    source.last_modified = res.lastModified ?? source.last_modified;
    source.last_ok_at = new Date();
    source.consecutive_failures = 0;
    if (newCount > 0) lastIngestAt = new Date();
    if (wasFailing && st.alerted) {
      st.alerted = false;
      void notifyAdmin(`✅ <b>Fuente recuperada</b>: ${escapeHtml(source.label)}`);
    }
    // Frecuencia adaptativa.
    st.intervalS = newCount > 0 ? Math.max(source.min_interval_s, Math.round(st.intervalS * 0.6)) : Math.min(source.max_interval_s, Math.round(st.intervalS * 1.25));
  } catch (err) {
    const e = err as Error & { rateLimited?: boolean };
    error = e.message.slice(0, 300);
    source.consecutive_failures++;
    await pool.query(
      "UPDATE sources SET last_error_at = now(), last_error = $2, consecutive_failures = consecutive_failures + 1, updated_at = now() WHERE id = $1",
      [source.id, error],
    );
    st.intervalS = e.rateLimited ? 3600 : Math.min(1800, Math.max(source.min_interval_s, st.intervalS * 2));
    if (source.consecutive_failures >= config.failureAlertThreshold && !st.alerted) {
      st.alerted = true;
      void notifyAdmin(`⚠️ <b>Fuente caída</b>: ${escapeHtml(source.label)}\n${escapeHtml(error)}\nSe seguirá reintentando cada vez más espaciado.`);
    }
    log.warn("fuente con error", { source: source.id, err: error, failures: source.consecutive_failures });
  } finally {
    const duration = Date.now() - started;
    await pool
      .query("INSERT INTO source_fetches (source_id, status, duration_ms, items, new_items, error) VALUES ($1,$2,$3,$4,$5,$6)", [source.id, status, duration, itemsCount, newCount, error])
      .catch(() => undefined);
    if (newCount > 0) log.info("novedades", { source: source.id, new: newCount, ms: duration });
    // Pequeño margen aleatorio para no sincronizar peticiones.
    const jitter = 1 + (Math.random() * 0.2 - 0.1);
    st.nextAt = Date.now() + st.intervalS * 1000 * jitter;
    st.running = false;
    running--;
  }
}

let timer: NodeJS.Timeout | null = null;

export function startScheduler() {
  const tick = () => {
    const now = Date.now();
    for (const s of sources) {
      if (running >= config.maxConcurrency) break;
      const st = state.get(s.id);
      if (!st || st.running || st.nextAt > now) continue;
      void poll(s, st);
    }
  };
  timer = setInterval(tick, 250);
  // Recargar fuentes cada 5 minutos (por si se cambian en la base de datos).
  setInterval(() => void loadSources().catch((err) => log.error("no se pudieron recargar las fuentes", { err: (err as Error).message })), 5 * 60_000);
}

export function stopScheduler() {
  if (timer) clearInterval(timer);
}
