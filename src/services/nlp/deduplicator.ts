// Deduplicación por URL canónica + similitud de titulares (Jaccard sobre tokens).
import type { FeedItem } from "@/lib/types";

const STOP = new Set(
  "the a an of to in on for and or is are with as at by from after before its it this that over amid says said new el la los las de del y en por para con un una que se su al es".split(" "),
);

export function canonicalUrl(url: string): string {
  try {
    const u = new URL(url);
    return `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/$/, "")}`.toLowerCase();
  } catch {
    return url.toLowerCase();
  }
}

export function titleTokens(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9$ ]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2 && !STOP.has(t)),
  );
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / (a.size + b.size - inter);
}

/** Mantiene el primer ítem de cada grupo (orden de entrada = prioridad) y fusiona tickers. */
export function dedupe(items: FeedItem[], threshold = 0.6): FeedItem[] {
  const out: FeedItem[] = [];
  const urls = new Set<string>();
  const tokens: Set<string>[] = [];
  for (const item of items) {
    const cu = canonicalUrl(item.url);
    if (urls.has(cu)) continue;
    const tk = titleTokens(item.title);
    const dupIdx = tokens.findIndex((t) => jaccard(t, tk) >= threshold);
    if (dupIdx >= 0) {
      const keep = out[dupIdx];
      keep.tickers = Array.from(new Set([...keep.tickers, ...item.tickers])).slice(0, 6);
      continue;
    }
    urls.add(cu);
    tokens.push(tk);
    out.push({ ...item });
  }
  return out;
}
