// Motor RSS multi-fuente. Cada feed se cachea por separado (60-180s) y está
// protegido por su propio circuit breaker: una fuente caída no afecta al resto.
import Parser from "rss-parser";
import { cached } from "../cache/memoryCache";
import { guarded } from "../cache/circuitBreaker";
import { fetchWithTimeout } from "@/lib/utils";
import type { FeedSourceType } from "@/lib/types";
import type { RawItem } from "../nlp/pipeline";

export interface RssSource {
  id: string;
  label: string;
  url: string;
  type: FeedSourceType;
  ttlMs?: number;
}

export const DEFAULT_NEWS_FEEDS: RssSource[] = [
  { id: "mw-pulse", label: "MarketWatch", url: "https://feeds.content.dowjones.io/public/rss/mw_marketpulse", type: "news", ttlMs: 60_000 },
  { id: "mw-top", label: "MarketWatch", url: "https://feeds.content.dowjones.io/public/rss/mw_topstories", type: "news" },
  { id: "cnbc-top", label: "CNBC", url: "https://www.cnbc.com/id/100003114/device/rss/rss.html", type: "news" },
  { id: "cnbc-markets", label: "CNBC Markets", url: "https://www.cnbc.com/id/10000664/device/rss/rss.html", type: "news" },
  { id: "yahoo", label: "Yahoo Finance", url: "https://finance.yahoo.com/news/rssindex", type: "news" },
  { id: "investing", label: "Investing.com", url: "https://www.investing.com/rss/news_25.rss", type: "news" },
  { id: "coindesk", label: "CoinDesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/", type: "news" },
  { id: "cointelegraph", label: "Cointelegraph", url: "https://cointelegraph.com/rss", type: "news" },
  { id: "fed", label: "Federal Reserve", url: "https://www.federalreserve.gov/feeds/press_all.xml", type: "news", ttlMs: 600_000 },
  { id: "sec-press", label: "SEC", url: "https://www.sec.gov/news/pressreleases.rss", type: "filing", ttlMs: 600_000 },
  {
    id: "sec-8k",
    label: "SEC EDGAR 8-K",
    url: "https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=8-K&company=&dateb=&owner=include&count=40&output=atom",
    type: "filing",
    ttlMs: 300_000,
  },
];

function parseList(env: string | undefined, type: FeedSourceType, prefix: string): RssSource[] {
  return (env ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((url, i) => {
      let label = prefix;
      try {
        label = `${prefix} · ${new URL(url).hostname.replace(/^www\./, "")}`;
      } catch {
        /* url inválida: se descartará al fallar */
      }
      return { id: `${type}-${i}`, label, url, type, ttlMs: 90_000 };
    });
}

export function configuredFeeds(): RssSource[] {
  return [
    ...DEFAULT_NEWS_FEEDS,
    ...parseList(process.env.EXTRA_NEWS_RSS_URLS, "news", "RSS"),
    // Puentes sociales (Nitter / RSSHub / listas curadas de X)
    ...parseList(process.env.SOCIAL_RSS_URLS, "social", "X/Social"),
  ];
}

const parser = new Parser({ timeout: 6000 });

function userAgentFor(url: string) {
  // La SEC exige un User-Agent declarado con contacto.
  if (url.includes("sec.gov")) return process.env.SEC_USER_AGENT || "PulseTerminal research-bot admin@pulse-terminal.local";
  return "Mozilla/5.0 (compatible; PulseTerminal/0.1; RSS reader)";
}

export async function fetchRssSource(src: RssSource): Promise<RawItem[]> {
  const r = await cached(
    `rss:${src.id}:${src.url}`,
    () =>
      guarded(`rss:${src.id}`, async () => {
        const res = await fetchWithTimeout(src.url, { timeoutMs: 6000, headers: { "User-Agent": userAgentFor(src.url) } });
        if (!res.ok) throw new Error(`${src.label} HTTP ${res.status}`);
        const xml = await res.text();
        const feed = await parser.parseString(xml);
        return (feed.items ?? []).slice(0, 30).map<RawItem>((it) => ({
          title: it.title ?? "",
          summary: it.contentSnippet ?? it.content ?? it.summary ?? "",
          url: it.link ?? "",
          source: src.label,
          sourceType: src.type,
          publishedAt: it.isoDate ?? it.pubDate,
          author: it.creator ?? (it as { author?: string }).author,
        }));
      }),
    { ttlMs: src.ttlMs ?? 120_000, staleMs: 30 * 60_000 },
  );
  return r.value;
}
