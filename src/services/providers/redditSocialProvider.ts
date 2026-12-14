// Reddit Finance: JSON público de subreddits (sin auth) con fallback a RSS.
import { cached } from "../cache/memoryCache";
import { guarded } from "../cache/circuitBreaker";
import { fetchWithTimeout } from "@/lib/utils";
import { fetchRssSource } from "./rssNewsProvider";
import type { RawItem } from "../nlp/pipeline";

interface RedditListing {
  data: {
    children: {
      data: {
        id: string;
        title: string;
        selftext?: string;
        permalink: string;
        created_utc: number;
        author: string;
        score: number;
        num_comments: number;
        stickied?: boolean;
        link_flair_text?: string;
      };
    }[];
  };
}

export function subreddits(): string[] {
  return (process.env.REDDIT_SUBREDDITS || "wallstreetbets,stocks,investing,CryptoCurrency")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function fetchSubJson(sub: string): Promise<RawItem[]> {
  const res = await fetchWithTimeout(`https://www.reddit.com/r/${sub}/hot.json?limit=20&raw_json=1`, { timeoutMs: 5000 });
  if (!res.ok) throw new Error(`Reddit HTTP ${res.status}`);
  const json = (await res.json()) as RedditListing;
  return json.data.children
    .map((c) => c.data)
    .filter((p) => !p.stickied)
    .map((p) => ({
      id: `rd-${p.id}`,
      title: p.title,
      summary: (p.selftext ?? "").slice(0, 400),
      url: `https://www.reddit.com${p.permalink}`,
      source: `r/${sub}`,
      sourceType: "social" as const,
      publishedAt: new Date(p.created_utc * 1000).toISOString(),
      author: `u/${p.author} · ▲${p.score} · 💬${p.num_comments}`,
    }));
}

export async function fetchReddit(sub: string): Promise<RawItem[]> {
  const r = await cached(
    `reddit:${sub}`,
    () =>
      guarded(`reddit:${sub}`, async () => {
        try {
          return await fetchSubJson(sub);
        } catch {
          // Fallback: RSS público del subreddit
          return fetchRssSource({ id: `reddit-rss-${sub}`, label: `r/${sub}`, url: `https://www.reddit.com/r/${sub}/hot/.rss`, type: "social" });
        }
      }),
    { ttlMs: 120_000, staleMs: 30 * 60_000 },
  );
  return r.value;
}
