// Pipeline de procesamiento aplicado a CADA ítem ingerido:
// limpieza → extracción de tickers → sentimiento/impacto/categoría.
import type { FeedItem, FeedSourceType } from "@/lib/types";
import { hashString } from "@/lib/random";
import { extractTickers } from "./tickerExtractor";
import { analyzeSentiment } from "./sentimentAnalyzer";

export interface RawItem {
  title: string;
  summary?: string;
  url: string;
  source: string;
  sourceType: FeedSourceType;
  publishedAt: string | Date | undefined;
  author?: string;
  quality?: "live" | "demo";
  id?: string;
}

export function stripHtml(s: string | undefined, max = 320): string {
  if (!s) return "";
  const text = s
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function processItem(raw: RawItem): FeedItem | null {
  const title = stripHtml(raw.title, 240);
  if (!title || !raw.url) return null;
  const summary = stripHtml(raw.summary);
  const text = `${title}. ${summary}`;
  const tickers = extractTickers(text);
  const s = analyzeSentiment(text, tickers);
  const date = raw.publishedAt ? new Date(raw.publishedAt) : new Date();
  const publishedAt = Number.isNaN(date.getTime()) ? new Date().toISOString() : new Date(Math.min(date.getTime(), Date.now())).toISOString();
  return {
    id: raw.id ?? `f${hashString(raw.url + title).toString(36)}`,
    title,
    summary: summary === title ? "" : summary,
    url: raw.url,
    source: raw.source,
    sourceType: raw.sourceType,
    category: s.category,
    tickers,
    tags: s.tags,
    sentiment: s.sentiment,
    sentimentScore: s.score,
    impact: s.impact,
    author: raw.author,
    publishedAt,
    quality: raw.quality ?? "live",
  };
}
