// Contenido inicial de la red social (determinista): publicaciones de los perfiles
// de ejemplo con tarjetas de operación, gráfico y noticia, "Me gusta", comentarios
// con hilos, citas y relaciones de seguimiento. Lo usan la memoria y PostgreSQL.
import type { Attachment } from "@/lib/social";
import type { FeedItem, TradePost } from "@/lib/types";
import { pick, seeded } from "@/lib/random";
import { PERSONAS } from "./seedData";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const OFFICIAL = {
  username: "inversum",
  displayName: "Inversum",
  bio: "Cuenta oficial. Novedades de la plataforma y guías rápidas. Las carteras de la comunidad son simuladas.",
};

export interface SeedPost {
  id: string;
  author: string;
  body: string;
  attachment: Attachment | null;
  repostOfId: string | null;
  createdAt: Date;
}
export interface SeedComment {
  id: string;
  postId: string;
  author: string;
  parentId: string | null;
  body: string;
  createdAt: Date;
}
export interface NetworkSeed {
  posts: SeedPost[];
  likes: { postId: string; username: string }[];
  comments: SeedComment[];
  follows: [string, string][];
}

const TRADE_INTROS = ["", "", "Nueva posición 👇", "Entro aquí. Tesis abajo.", "Publicada. Stop definido.", "Idea para esta semana:"];

const IDEAS = [
  "Vigilando ${S}: lleva tres sesiones cerrando por encima de la media de 20. Si confirma, entro la semana que viene.",
  "¿Alguien más ve la divergencia en ${S}? El precio sube, pero el volumen se apaga.",
  "Mi regla de hoy: si ${S} pierde el mínimo de ayer, fuera. Sin discusiones.",
  "${S} es de esos nombres que prefiero comprar aburrido que perseguir en verde.",
  "Lo que me gusta de ${S}: márgenes. Lo que no: valoración. Veredicto: espero un retroceso.",
  "Reduzco exposición a ${S} antes del dato de inflación. Prefiero llegar con liquidez.",
  "Gráfico de ${S} 👀 La estructura sigue alcista mientras respete el último mínimo.",
  "¿Qué opináis de ${S} a estos precios? Abro debate.",
  "Paciencia con ${S}. Las mejores entradas que he tenido fueron las que más me costó esperar.",
  "Rango estrecho en ${S} desde hace días. Cuando rompa, el movimiento puede ser grande.",
];

const NEWS_TAKES = [
  "Ojo a esto. Puede mover ${S} en los próximos días.",
  "Esto cambia mi lectura del mercado esta semana.",
  "Titular importante. ¿Cómo lo estáis interpretando?",
  "El mercado ya lo descontaba a medias. Veremos la reacción al cierre.",
];

const QUOTES = ["Muy de acuerdo con esto 👇", "Interesante, aunque yo lo veo distinto.", "Guardado. Buen análisis.", "Esto es exactamente lo que comentábamos ayer."];

const COMMENTS = [
  "¿Dónde pones el stop?",
  "Buena lectura, yo también lo vi en el gráfico de 4 h 👀",
  "No sé, el volumen no acompaña tanto como parece.",
  "Copiada en mi cartera simulada, a ver qué tal.",
  "Gran tesis, aunque yo esperaría al cierre semanal.",
  "¿Qué tamaño de posición usas para esto?",
  "Los resultados del sector la semana que viene pueden cambiarlo todo.",
  "Totalmente de acuerdo.",
];

const REPLIES = ["Bajo el mínimo de la semana pasada.", "Pequeño, un 3-4 % como mucho.", "Justo, por eso entro en dos partes.", "Gracias 🙏"];

function fill(t: string, symbol: string) {
  return t.replaceAll("${S}", `$${symbol}`);
}

/**
 * @param priceAt precio de un activo en un instante (coherente con el simulador anclado).
 * @param news    noticias recientes para comentar (opcional; si no hay, no se crean tarjetas de noticia).
 */
export function generateNetworkSeed(now: number, trades: TradePost[], news: FeedItem[], priceAt: (symbol: string, t: number) => number | null): NetworkSeed {
  const r = seeded(`network:${Math.floor(now / DAY)}`);
  const posts: SeedPost[] = [];
  const likes: NetworkSeed["likes"] = [];
  const comments: SeedComment[] = [];
  const follows: [string, string][] = [];
  const names = PERSONAS.map((p) => p.username);

  posts.push({
    id: "p_welcome",
    author: OFFICIAL.username,
    body: "Bienvenido a Inversum. Publica ideas, comenta noticias y comparte operaciones o gráficos con un clic. Toca cualquier $TICKER para ver su gráfico. Las carteras son simuladas: aquí se aprende sin arriesgar dinero.",
    attachment: null,
    repostOfId: null,
    createdAt: new Date(now - 6 * DAY),
  });

  // Operaciones recientes → publicaciones con tarjeta de operación.
  for (const t of trades.filter((x) => Date.parse(x.openedAt) > now - 12 * DAY).slice(0, 36)) {
    posts.push({
      id: `p_${t.id}`,
      author: t.username,
      body: pick(r, TRADE_INTROS),
      attachment: { kind: "trade", tradeId: t.id },
      repostOfId: null,
      createdAt: new Date(t.openedAt),
    });
  }

  // Ideas con o sin gráfico.
  for (const p of PERSONAS) {
    for (let i = 0; i < 3; i++) {
      const symbol = pick(r, p.universe);
      const at = Math.floor(now - Math.pow(r(), 1.3) * 6 * DAY - 10 * 60_000);
      const price = priceAt(symbol, at);
      const withChart = r() < 0.55 && price != null;
      const after = priceAt(symbol, at - DAY);
      posts.push({
        id: `p_idea_${p.username}_${i}`,
        author: p.username,
        body: fill(pick(r, IDEAS), symbol),
        attachment: withChart ? { kind: "chart", symbol, price: price!, change1d: after ? (price! / after - 1) * 100 : 0, range: r() < 0.5 ? "24h" : "1m" } : null,
        repostOfId: null,
        createdAt: new Date(at),
      });
    }
  }

  posts.push(...newsSeedPosts(now, news));

  // Citas y reposts.
  const originals = posts.filter((p) => p.author !== OFFICIAL.username);
  for (let i = 0; i < 5 && originals.length; i++) {
    const orig = pick(r, originals);
    const author = pick(r, names.filter((n) => n !== orig.author));
    const quote = r() < 0.6;
    posts.push({
      id: `p_rp_${i}_${orig.id}`,
      author,
      body: quote ? pick(r, QUOTES) : "",
      attachment: null,
      repostOfId: orig.id,
      createdAt: new Date(Math.min(now - 60_000, orig.createdAt.getTime() + (1 + r() * 20) * HOUR)),
    });
  }

  // Me gusta y comentarios (con algunas respuestas en hilo).
  for (const post of posts) {
    const others = names.filter((n) => n !== post.author);
    const nLikes = Math.floor(Math.pow(r(), 1.6) * Math.min(8, others.length));
    const shuffled = [...others].sort(() => r() - 0.5);
    for (const u of shuffled.slice(0, nLikes)) likes.push({ postId: post.id, username: u });
    if ((post.repostOfId && !post.body) || post.author === OFFICIAL.username) continue;
    const nComments = r() < 0.4 ? 1 + Math.floor(r() * 3) : 0;
    // Autores y textos distintos dentro de una misma publicación.
    const authors = [...others].sort(() => r() - 0.5);
    const bodies = [...COMMENTS].sort(() => r() - 0.5);
    for (let c = 0; c < nComments; c++) {
      const id = `pc_${post.id}_${c}`;
      const at = new Date(Math.min(now - 30_000, post.createdAt.getTime() + (c + 1) * (20 + r() * 120) * 60_000));
      comments.push({ id, postId: post.id, author: authors[c % authors.length], parentId: null, body: bodies[c % bodies.length], createdAt: at });
      if (r() < 0.35) {
        comments.push({
          id: `${id}_r`,
          postId: post.id,
          author: post.author,
          parentId: id,
          body: pick(r, REPLIES),
          createdAt: new Date(Math.min(now - 20_000, at.getTime() + (5 + r() * 60) * 60_000)),
        });
      }
    }
  }

  // Seguimientos entre perfiles de ejemplo.
  for (const a of names) {
    const others = names.filter((n) => n !== a).sort(() => r() - 0.5);
    for (const b of others.slice(0, 3 + Math.floor(r() * 3))) follows.push([a, b]);
  }

  posts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return { posts, likes, comments, follows };
}

/** Publicaciones de ejemplo que comentan noticias reales recientes (se crean cuando hay feed). */
export function newsSeedPosts(now: number, news: FeedItem[]): SeedPost[] {
  const r = seeded(`network-news:${Math.floor(now / HOUR)}`);
  const names = PERSONAS.map((p) => p.username);
  const relevant = news.filter((n) => n.sourceType !== "community" && n.tickers.length && Date.parse(n.publishedAt) > now - 2 * DAY).slice(0, 6);
  return relevant.map((n, i) => ({
    id: `p_news_${Math.floor(now / HOUR)}_${i}`,
    author: pick(r, names),
    body: fill(pick(r, NEWS_TAKES), n.tickers[0]),
    attachment: {
      kind: "news",
      id: n.id,
      title: n.title,
      source: n.source,
      url: n.url,
      publishedAt: n.publishedAt,
      tickers: n.tickers.slice(0, 4),
      sentiment: n.sentiment,
      impact: n.impact,
      demo: n.quality === "demo" || undefined,
    },
    repostOfId: null,
    createdAt: new Date(Math.min(Date.parse(n.publishedAt) + (5 + r() * 40) * 60_000, now - 60_000)),
  }));
}
