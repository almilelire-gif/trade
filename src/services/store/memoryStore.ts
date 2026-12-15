// Almacén en memoria (fallback sin base de datos). Se siembra con datos ricos
// anclados al precio actual para que las rentabilidades sean coherentes.
import type { AssetQuote, Comment, FeedItem, TradePost, Trader } from "@/lib/types";
import { ASSET_MAP } from "@/lib/assets";
import { simPriceAt } from "../providers/mockLiveProvider";
import { generateSeed } from "../social/seedData";
import { generateNetworkSeed } from "../social/networkSeed";
import { MemoryNetwork } from "./memoryNetwork";
import type { DataStore, NewTrade, TradeFilter } from "./types";
import { defaultTrader } from "./types";

interface MemState {
  traders: Map<string, Trader>;
  trades: TradePost[];
  comments: Comment[];
  community: FeedItem[];
  likes: Map<string, Set<string>>;
}

export class MemoryStore implements DataStore {
  readonly mode = "memory" as const;
  readonly net: MemoryNetwork;
  private constructor(private s: MemState) {
    this.net = new MemoryNetwork(s.traders);
  }

  static create(quotes: Record<string, AssetQuote>): MemoryStore {
    const now = Date.now();
    const anchors: Record<string, number> = {};
    for (const [sym, q] of Object.entries(quotes)) {
      const def = ASSET_MAP[sym];
      if (def) anchors[sym] = q.price / simPriceAt(def, now);
    }
    const seed = generateSeed(now, anchors);
    const store = new MemoryStore({
      traders: new Map(seed.traders.map((t) => [t.username, t])),
      trades: seed.trades,
      comments: seed.comments,
      community: [],
      likes: new Map(),
    });
    const priceAt = (symbol: string, t: number) => (ASSET_MAP[symbol] ? simPriceAt(ASSET_MAP[symbol], t) * (anchors[symbol] ?? 1) : null);
    store.net.load(generateNetworkSeed(now, seed.trades, [], priceAt));
    return store;
  }

  async listTraders() {
    return Array.from(this.s.traders.values());
  }
  async getTrader(username: string) {
    return this.s.traders.get(username) ?? null;
  }
  async ensureTrader(username: string) {
    let t = this.s.traders.get(username);
    if (!t) {
      t = defaultTrader(username);
      this.s.traders.set(username, t);
    }
    return t;
  }
  async listTrades(f: TradeFilter = {}) {
    let list = this.s.trades;
    if (f.username) list = list.filter((t) => t.username === f.username);
    if (f.usernames) list = list.filter((t) => f.usernames!.includes(t.username));
    if (f.symbol) list = list.filter((t) => t.symbol === f.symbol);
    if (f.status) list = list.filter((t) => t.status === f.status);
    return list.slice(0, f.limit ?? 1000).map((t) => ({ ...t }));
  }
  async getTrade(id: string) {
    return this.s.trades.find((t) => t.id === id) ?? null;
  }
  async createTrade(input: NewTrade) {
    await this.ensureTrader(input.username);
    const trade: TradePost = {
      ...input,
      id: `t_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      status: "OPEN",
      exitPrice: null,
      openedAt: new Date().toISOString(),
      closedAt: null,
      commentCount: 0,
      likeCount: 0,
    };
    this.s.trades.unshift(trade);
    return trade;
  }
  async closeTrade(id: string, exitPrice: number) {
    const t = this.s.trades.find((x) => x.id === id);
    if (!t) throw new Error("Operación no encontrada");
    if (t.status === "CLOSED") throw new Error("La operación ya está cerrada");
    t.status = "CLOSED";
    t.exitPrice = exitPrice;
    t.closedAt = new Date().toISOString();
    return { ...t };
  }
  async setLike(tradeId: string, username: string, like: boolean) {
    const t = this.s.trades.find((x) => x.id === tradeId);
    if (!t) throw new Error("Operación no encontrada");
    const set = this.s.likes.get(tradeId) ?? new Set<string>();
    if (like) set.add(username);
    else set.delete(username);
    this.s.likes.set(tradeId, set);
    t.likeCount = set.size;
    return set.size;
  }
  async listComments(tradeId: string) {
    return this.s.comments.filter((c) => c.tradeId === tradeId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
  async addComment(tradeId: string, username: string, body: string) {
    const t = this.s.trades.find((x) => x.id === tradeId);
    if (!t) throw new Error("Operación no encontrada");
    await this.ensureTrader(username);
    const c: Comment = { id: `c_${Date.now().toString(36)}`, tradeId, username, body, createdAt: new Date().toISOString() };
    this.s.comments.push(c);
    t.commentCount += 1;
    return c;
  }
  async listCommunityPosts(limit: number) {
    return this.s.community.slice(0, limit);
  }
  async addCommunityPost(item: FeedItem) {
    this.s.community.unshift(item);
    this.s.community = this.s.community.slice(0, 500);
    return item;
  }
  async saveFeedItems() {
    /* en memoria no hace falta persistir: las fuentes ya están cacheadas */
  }
  async saveSnapshots() {
    /* no-op en memoria */
  }
}
