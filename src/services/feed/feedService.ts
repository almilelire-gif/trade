// Orquestador del feed: RSS multi-fuente + Reddit + puentes sociales + comunidad,
// procesado por el pipeline NLP, deduplicado y con relleno DEMO si hace falta.
import type { FeedItem, FeedResponse, ProviderStatus } from "@/lib/types";
import { isDemoMode } from "@/lib/utils";
import { cached } from "../cache/memoryCache";
import { configuredFeeds, fetchRssSource } from "../providers/rssNewsProvider";
import { fetchReddit, subreddits } from "../providers/redditSocialProvider";
import { generateDemoNews } from "../providers/demoNewsProvider";
import { engineConfigured, fetchEngineNews } from "../providers/engineProvider";
import { processItem, type RawItem } from "../nlp/pipeline";
import { dedupe } from "../nlp/deduplicator";
import { getStore } from "../store";

const MIN_LIVE_ITEMS = 25;
const MAX_AGE_MS = 72 * 3600_000;
const BUDGET_MS = 4000;

function budget<T>(p: Promise<T>): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error("tiempo de espera agotado")), BUDGET_MS))]);
}

interface Job {
  id: string;
  label: string;
  run: () => Promise<RawItem[]>;
}

/** Mínimo de noticias recientes para dar por bueno el motor; si trae menos, se completa con RSS directo. */
const MIN_ENGINE_ITEMS = 20;

async function buildFeed(): Promise<FeedResponse> {
  // 1) Motor de noticias 24/7, si está configurado.
  let engineItems: FeedItem[] = [];
  const engineSources: ProviderStatus[] = [];
  if (!isDemoMode() && engineConfigured()) {
    try {
      engineItems = await fetchEngineNews();
      engineSources.push({ id: "engine", label: "Motor de noticias 24/7", ok: true, count: engineItems.length, quality: "live" });
    } catch (err) {
      engineSources.push({ id: "engine", label: "Motor de noticias 24/7", ok: false, count: 0, quality: "live", message: String((err as Error).message ?? err) });
    }
  }
  const useEngine = engineItems.length >= MIN_ENGINE_ITEMS;

  // 2) Modo directo (lectura de RSS desde Vercel): sin motor o como respaldo si el motor falla.
  const jobs: Job[] = isDemoMode() || useEngine
    ? []
    : [
        ...configuredFeeds().map((s) => ({ id: s.id, label: s.label, run: () => fetchRssSource(s) })),
        ...subreddits().map((sub) => ({ id: `reddit-${sub}`, label: `r/${sub}`, run: () => fetchReddit(sub) })),
      ];

  const settled = await Promise.allSettled(jobs.map((j) => budget(j.run())));
  const sources: ProviderStatus[] = [...engineSources];
  const raw: RawItem[] = [];
  settled.forEach((r, i) => {
    const job = jobs[i];
    if (r.status === "fulfilled") {
      raw.push(...r.value);
      sources.push({ id: job.id, label: job.label, ok: true, count: r.value.length, quality: "live" });
    } else {
      sources.push({ id: job.id, label: job.label, ok: false, count: 0, quality: "live", message: String(r.reason?.message ?? r.reason) });
    }
  });

  const now = Date.now();
  let live = [...engineItems, ...raw.map(processItem)]
    .filter((x): x is FeedItem => !!x && now - new Date(x.publishedAt).getTime() < MAX_AGE_MS);
  // Orden ascendente para que la deduplicación conserve la primera publicación.
  live.sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
  live = dedupe(live);

  // Mensajes rápidos de la comunidad (persistidos en BD o memoria).
  let community: FeedItem[] = [];
  try {
    community = await (await getStore()).listCommunityPosts(60);
  } catch {
    community = [];
  }
  sources.push({ id: "community", label: "Comunidad", ok: true, count: community.length, quality: "live" });

  let demo: FeedItem[] = [];
  if (live.length < MIN_LIVE_ITEMS) {
    demo = generateDemoNews(now)
      .map(processItem)
      .filter((x): x is FeedItem => !!x);
    sources.push({ id: "demo", label: "Generador DEMO", ok: true, count: demo.length, quality: "demo", message: "Relleno mientras no hay suficientes fuentes reales" });
  }

  const items = [...live, ...community, ...demo]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 300);

  // Con el motor activo, el histórico ya lo guarda él.
  if (live.length && !useEngine) persistFeed(live).catch(() => undefined);
  return { items, generatedAt: new Date(now).toISOString(), sources };
}

let lastPersist = 0;
async function persistFeed(items: FeedItem[]) {
  if (Date.now() - lastPersist < 5 * 60_000) return;
  lastPersist = Date.now();
  const store = await getStore();
  await store.saveFeedItems(items);
}

export async function getFeed(): Promise<FeedResponse> {
  const r = await cached("feed:all", buildFeed, { ttlMs: 15_000, staleMs: 120_000 });
  return r.value;
}
