// Lógica de la red social por encima del almacén: sesión actual, resolución de
// tarjetas de operación con precio en vivo y contenido de bienvenida.
import type { Lang, Me, PostView, ShareAttachment } from "@/lib/social";
import type { TradeView } from "@/lib/types";
import { sessionUsername } from "@/lib/auth";
import { getQuotesMap } from "../market/marketService";
import { getStore } from "../store";
import { NetworkError } from "../store/networkTypes";
import { newsSeedPosts, OFFICIAL } from "./networkSeed";
import { toTradeView } from "./stats";

export { NetworkError } from "../store/networkTypes";

/** Cuenta de la sesión actual (null si no hay sesión o la cuenta ya no existe). */
export async function currentMe(): Promise<Me | null> {
  const username = await sessionUsername();
  if (!username) return null;
  const store = await getStore();
  return store.net.getMe(username);
}

export async function requireMe(): Promise<Me> {
  const me = await currentMe();
  if (!me) throw new NetworkError("auth_required", 401);
  return me;
}

/** Añade a cada publicación su operación con precio y rentabilidad actuales. */
export async function hydratePosts(posts: PostView[]): Promise<PostView[]> {
  const ids = new Set<string>();
  for (const p of posts) {
    if (p.attachment?.kind === "trade") ids.add(p.attachment.tradeId);
    if (p.repostOf?.attachment?.kind === "trade") ids.add(p.repostOf.attachment.tradeId);
  }
  if (!ids.size) return posts;
  const [store, quotes] = await Promise.all([getStore(), getQuotesMap()]);
  const trades = (await Promise.all([...ids].map((id) => store.getTrade(id)))).filter((t) => t !== null);
  const traders = new Map((await Promise.all([...new Set(trades.map((t) => t.username))].map((u) => store.getTrader(u)))).filter((t) => t !== null).map((t) => [t.username, t]));
  const views = new Map<string, TradeView>(trades.map((t) => [t.id, toTradeView(t, quotes, traders.get(t.username))]));
  const fill = (p: PostView): PostView => ({
    ...p,
    trade: p.attachment?.kind === "trade" ? (views.get(p.attachment.tradeId) ?? null) : undefined,
    repostOf: p.repostOf ? fill(p.repostOf) : p.repostOf,
  });
  return posts.map(fill);
}

const g = globalThis as unknown as { __invNewsSeed?: number };

/**
 * Mantiene vivo el feed de ejemplo: si en 2 días nadie ha comentado una noticia,
 * los perfiles de ejemplo comentan las noticias reales más recientes (una vez por hora y proceso).
 */
export function maybeSeedNews() {
  const now = Date.now();
  if (g.__invNewsSeed && now - g.__invNewsSeed < 3_600_000) return;
  g.__invNewsSeed = now;
  void (async () => {
    const store = await getStore();
    const recent = await store.net.listPosts({ feed: "all", limit: 60 });
    if (recent.some((p) => p.attachment?.kind === "news" && Date.parse(p.createdAt) > now - 2 * 86_400_000)) return;
    const { getFeed } = await import("../feed/feedService");
    const feed = await getFeed();
    for (const p of newsSeedPosts(now, feed.items)) {
      await store.net.createPost({ id: p.id, author: p.author, body: p.body, attachment: p.attachment, createdAt: p.createdAt }).catch(() => undefined);
    }
  })().catch((err) => console.warn("[social] semilla de noticias:", err instanceof Error ? err.message : err));
}

const MIN = 60_000;

const INBOX: Record<Lang, Record<string, string>> = {
  es: {
    welcome: "¡Hola! Te damos la bienvenida a Inversum 👋 Aquí puedes publicar ideas, adjuntar noticias, operaciones y gráficos, y hablar por mensaje con otros inversores. Toca cualquier $TICKER para abrir su gráfico. Todo funciona con carteras simuladas.",
    lucia1: "¡Hola! Vi que acabas de llegar. Si tienes dudas para empezar, pregúntame 🙂",
    me1: "¡Gracias! Estoy empezando. ¿Alguna idea para aprender?",
    lucia2: "Mira esta operación mía, la tesis está explicada. Fíjate en el plazo y en el tamaño de la posición:",
    satoshi1: "¿Has visto cómo se mueve hoy?",
    me2: "Sí, ¡vaya día!",
    marta1: "Te paso este gráfico del oro. Lo comentamos el lunes con el dato de empleo.",
  },
  en: {
    welcome: "Hi! Welcome to Inversum 👋 Post ideas, attach news, trades and charts, and message other investors. Tap any $TICKER to open its chart. Everything runs on simulated portfolios.",
    lucia1: "Hi! I saw you just joined. If you have questions about getting started, just ask 🙂",
    me1: "Thanks! I'm just starting out. Any tips to learn?",
    lucia2: "Check out this trade of mine, the thesis is explained. Look at the horizon and the position size:",
    satoshi1: "Have you seen how it's moving today?",
    me2: "Yes, what a day!",
    marta1: "Here's this gold chart. Let's discuss it on Monday with the jobs report.",
  },
};

/** Conversaciones iniciales: bienvenida (todas las cuentas) y chats de ejemplo (cuentas demo). */
export async function seedInbox(username: string, lang: Lang, demo: boolean) {
  const store = await getStore();
  const net = store.net;
  const text = INBOX[lang];
  const now = Date.now();
  const at = (ms: number) => new Date(now - ms);
  try {
    const w = await net.openConversation(username, OFFICIAL.username);
    await net.sendMessage(w, OFFICIAL.username, text.welcome, null, at(demo ? 4 * 60 * MIN : MIN));
    await net.markRead(w, username, at(demo ? 3 * 60 * MIN : 2 * MIN));
    if (!demo) return;

    const quotes = await getQuotesMap();
    const [luciaTrade] = await store.listTrades({ username: "lucia_value", status: "OPEN", limit: 1 });
    const c1 = await net.openConversation(username, "lucia_value");
    await net.sendMessage(c1, "lucia_value", text.lucia1, null, at(180 * MIN));
    await net.sendMessage(c1, username, text.me1, null, at(170 * MIN));
    const trade: ShareAttachment | null = luciaTrade ? { kind: "trade", tradeId: luciaTrade.id } : null;
    await net.sendMessage(c1, "lucia_value", text.lucia2, trade, at(25 * MIN));

    const c2 = await net.openConversation(username, "satoshi_swing");
    await net.sendMessage(c2, "satoshi_swing", text.satoshi1, { kind: "ticker", symbol: "BTC" }, at(26 * 60 * MIN));
    await net.sendMessage(c2, username, text.me2, null, at(25 * 60 * MIN));

    const gold = quotes.GOLD;
    const c3 = await net.openConversation(username, "macro_marta");
    await net.sendMessage(c3, "macro_marta", text.marta1, gold ? { kind: "chart", symbol: "GOLD", price: gold.price, change1d: gold.change1d, range: "1m" } : { kind: "ticker", symbol: "GOLD" }, at(10 * MIN));

    for (const c of [c1, c2, c3]) await net.markRead(c, username, at(c === c2 ? 24 * 60 * MIN : 160 * MIN));
  } catch (err) {
    console.warn("[social] bandeja inicial:", err instanceof Error ? err.message : err);
  }
}
