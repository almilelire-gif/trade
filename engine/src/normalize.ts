// Normalización: URL canónica, identificador estable y análisis con el pipeline compartido de la web.
import { createHash } from "node:crypto";
import { processItem } from "@/services/nlp/pipeline";
import type { FeedItem } from "@/lib/types";
import type { ParsedEntry } from "./parse";

const TRACKING = /^(utm_[a-z]+|fbclid|gclid|mc_cid|mc_eid|guccounter|guce_referrer|guce_referrer_sig|cmpid|ref|src|mod|taid|yptr|ncid|soc_src|soc_trk|tpcc|xid|siteid|__source|smid|sh|rss|feedtype|partner)$/i;

export function canonicalize(raw: string): string {
  try {
    const u = new URL(raw);
    u.hash = "";
    u.hostname = u.hostname.toLowerCase().replace(/^www\./, "");
    const keep = [...u.searchParams.entries()].filter(([k]) => !TRACKING.test(k)).sort(([a], [b]) => a.localeCompare(b));
    u.search = "";
    for (const [k, v] of keep) u.searchParams.append(k, v);
    let s = u.toString();
    if (s.endsWith("/") && u.pathname !== "/") s = s.slice(0, -1);
    return s.replace(/^http:/, "https:");
  } catch {
    return raw.trim();
  }
}

export function stableId(key: string) {
  return "e" + createHash("sha1").update(key).digest("hex").slice(0, 20);
}

export interface NormalizedArticle extends FeedItem {
  canonicalUrl: string;
  publishedAtRaw: string | null;
  raw: Record<string, unknown>;
}

export function normalize(entry: ParsedEntry, source: { label: string; source_type: string }): NormalizedArticle | null {
  const canonicalUrl = canonicalize(entry.url);
  const item = processItem({
    title: entry.title,
    summary: entry.summary,
    url: entry.url,
    source: source.label,
    sourceType: source.source_type as FeedItem["sourceType"],
    publishedAt: entry.publishedAt,
    author: entry.author,
  });
  if (!item) return null;
  const published = entry.publishedAt ? new Date(entry.publishedAt) : null;
  return {
    ...item,
    id: stableId(entry.key ?? canonicalUrl),
    canonicalUrl,
    publishedAtRaw: published && !Number.isNaN(published.getTime()) ? published.toISOString() : null,
    raw: entry.raw,
  };
}
