// Descarga HTTP educada: petición condicional (ETag / Last-Modified), tiempo máximo,
// User-Agent identificable y separación mínima entre peticiones al mismo dominio.
import { config } from "./config";

export interface FetchResult {
  status: number;
  notModified: boolean;
  body: string;
  etag: string | null;
  lastModified: string | null;
  durationMs: number;
}

const MAX_BYTES = 5 * 1024 * 1024;

/** Separación mínima entre peticiones a un mismo dominio (ms). */
function hostGapMs(host: string) {
  if (host.endsWith("sec.gov")) return 150; // límite oficial: 10/s; vamos muy por debajo
  if (host.endsWith("reddit.com")) return 3000;
  if (host.endsWith("news.google.com")) return 3000;
  return 750;
}

const hostQueues = new Map<string, Promise<unknown>>();

function withHost<T>(host: string, fn: () => Promise<T>): Promise<T> {
  const prev = hostQueues.get(host) ?? Promise.resolve();
  const run = prev.then(fn, fn);
  // La siguiente petición a este dominio espera a que acabe esta y a la separación mínima.
  hostQueues.set(
    host,
    run.then(
      () => new Promise((r) => setTimeout(r, hostGapMs(host))),
      () => new Promise((r) => setTimeout(r, hostGapMs(host))),
    ),
  );
  return run;
}

export function userAgentFor(url: string) {
  const host = new URL(url).hostname;
  if (host.endsWith("sec.gov")) return `Inversum news engine ${config.secContact || "contact-not-configured"}`;
  return "Mozilla/5.0 (compatible; InversumBot/1.0; +https://trade-zeta-azure.vercel.app)";
}

export async function politeFetch(url: string, opts: { etag?: string | null; lastModified?: string | null; timeoutMs?: number } = {}): Promise<FetchResult> {
  const host = new URL(url).hostname;
  return withHost(host, async () => {
    const headers: Record<string, string> = {
      "User-Agent": userAgentFor(url),
      Accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.5",
      "Accept-Encoding": "gzip, deflate, br",
    };
    if (opts.etag) headers["If-None-Match"] = opts.etag;
    if (opts.lastModified) headers["If-Modified-Since"] = opts.lastModified;
    const start = Date.now();
    const res = await fetch(url, { headers, redirect: "follow", signal: AbortSignal.timeout(opts.timeoutMs ?? 10_000) });
    let body = "";
    if (res.status !== 304) {
      const buf = await res.arrayBuffer();
      if (buf.byteLength > MAX_BYTES) throw new Error(`respuesta demasiado grande (${buf.byteLength} bytes)`);
      body = new TextDecoder("utf-8").decode(buf);
    }
    return {
      status: res.status,
      notModified: res.status === 304,
      body,
      etag: res.headers.get("etag"),
      lastModified: res.headers.get("last-modified"),
      durationMs: Date.now() - start,
    };
  });
}
