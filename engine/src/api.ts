// API privada del motor. Solo Vercel la usa, con Authorization: Bearer <ENGINE_TOKEN>.
//   GET /health          → estado básico (sin datos sensibles, sin clave)
//   GET /v1/news         → noticias detectadas (?since=ISO&limit=N&includeBackfill=1)
//   GET /v1/sources      → salud y latencia de cada fuente
import { timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { config } from "./config";
import { pool } from "./db";
import { log } from "./log";
import { schedulerStats } from "./scheduler";

function authorized(req: http.IncomingMessage) {
  const h = req.headers.authorization ?? "";
  const given = Buffer.from(h.startsWith("Bearer ") ? h.slice(7) : "");
  const expected = Buffer.from(config.engineToken);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

function send(res: http.ServerResponse, status: number, body: unknown) {
  const json = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(json);
}

async function news(url: URL) {
  const sinceParam = url.searchParams.get("since");
  const since = sinceParam && !Number.isNaN(Date.parse(sinceParam)) ? new Date(sinceParam) : new Date(Date.now() - 72 * 3600_000);
  const limit = Math.min(500, Math.max(1, Number(url.searchParams.get("limit") ?? 300) || 300));
  const includeBackfill = url.searchParams.get("includeBackfill") === "1";
  const { rows } = await pool.query(
    `SELECT id, title, summary, url, source_label, source_type, tier, category, tickers, tags, sentiment, sentiment_score, impact, author,
            published_at, first_seen_at, backfill
       FROM articles
      WHERE first_seen_at > $1 AND ($3 OR NOT backfill OR published_at > now() - interval '72 hours')
      ORDER BY first_seen_at DESC
      LIMIT $2`,
    [since, limit, includeBackfill],
  );
  return {
    generatedAt: new Date().toISOString(),
    items: rows.map((r) => ({
      id: r.id,
      title: r.title,
      summary: r.summary,
      url: r.url,
      source: r.source_label,
      sourceType: r.source_type,
      tier: r.tier,
      category: r.category,
      tickers: r.tickers,
      tags: r.tags,
      sentiment: r.sentiment,
      sentimentScore: r.sentiment_score,
      impact: r.impact,
      author: r.author ?? undefined,
      // La web ordena por publishedAt: si la fuente no da fecha, usamos la de detección.
      publishedAt: (r.published_at ? (r.published_at < r.first_seen_at ? r.published_at : r.first_seen_at) : r.first_seen_at).toISOString(),
      detectedAt: r.first_seen_at.toISOString(),
      quality: "live",
    })),
  };
}

async function sourcesReport() {
  const { rows } = await pool.query(
    `SELECT s.id, s.label, s.tier, s.enabled, s.last_ok_at, s.last_error_at, s.last_error, s.consecutive_failures,
            COALESCE(a.items_24h, 0) AS items_24h, a.lag_p50_s, a.lag_p95_s
       FROM sources s
       LEFT JOIN LATERAL (
         SELECT count(*)::int AS items_24h,
                percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM first_seen_at - published_at))
                  FILTER (WHERE NOT backfill AND published_at IS NOT NULL AND first_seen_at >= published_at) AS lag_p50_s,
                percentile_cont(0.95) WITHIN GROUP (ORDER BY extract(epoch FROM first_seen_at - published_at))
                  FILTER (WHERE NOT backfill AND published_at IS NOT NULL AND first_seen_at >= published_at) AS lag_p95_s
           FROM articles WHERE source_id = s.id AND first_seen_at > now() - interval '24 hours'
       ) a ON true
      ORDER BY s.tier, s.id`,
  );
  return { generatedAt: new Date().toISOString(), sources: rows };
}

async function handle(req: http.IncomingMessage, res: http.ServerResponse) {
  const url = new URL(req.url ?? "/", "http://engine");
  if (req.method !== "GET") return send(res, 405, { error: "método no permitido" });
  if (url.pathname === "/health") {
    const { rows } = await pool.query<{ ok: number; failing: number }>(
      "SELECT count(*) FILTER (WHERE consecutive_failures = 0)::int AS ok, count(*) FILTER (WHERE consecutive_failures > 0)::int AS failing FROM sources WHERE enabled",
    );
    return send(res, 200, { ok: true, ...schedulerStats(), sourcesOk: rows[0]?.ok ?? 0, sourcesFailing: rows[0]?.failing ?? 0 });
  }
  if (!authorized(req)) return send(res, 401, { error: "no autorizado" });
  if (url.pathname === "/v1/news") return send(res, 200, await news(url));
  if (url.pathname === "/v1/sources") return send(res, 200, await sourcesReport());
  return send(res, 404, { error: "no encontrado" });
}

export function startApi() {
  const handler = (req: http.IncomingMessage, res: http.ServerResponse) => {
    handle(req, res).catch((err) => {
      log.error("api: error", { err: (err as Error).message, path: req.url });
      if (!res.headersSent) send(res, 500, { error: "error interno" });
    });
  };
  const tls = config.tlsCert && config.tlsKey;
  const server = tls ? https.createServer({ cert: readFileSync(config.tlsCert), key: readFileSync(config.tlsKey) }, handler) : http.createServer(handler);
  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;
  server.listen(config.port, () => log.info("api escuchando", { port: config.port, https: Boolean(tls) }));
  return server;
}
