import type { AssetQuote, Comment, FeedItem, TradePost, TradeStatus, Trader } from "@/lib/types";
import type { NetworkStore } from "./networkTypes";

export interface TradeFilter {
  username?: string;
  usernames?: string[];
  symbol?: string;
  status?: TradeStatus;
  limit?: number;
}

export type NewTrade = Pick<TradePost, "username" | "symbol" | "side" | "entryPrice" | "allocationPct" | "thesis" | "horizon">;

export interface DataStore {
  readonly mode: "memory" | "postgres";
  /** Red social: cuentas, publicaciones, interacciones y mensajes directos. */
  readonly net: NetworkStore;
  listTraders(): Promise<Trader[]>;
  getTrader(username: string): Promise<Trader | null>;
  ensureTrader(username: string): Promise<Trader>;
  listTrades(filter?: TradeFilter): Promise<TradePost[]>;
  getTrade(id: string): Promise<TradePost | null>;
  createTrade(input: NewTrade): Promise<TradePost>;
  /** Cierra una operación. No existe borrado: el historial es inmutable. */
  closeTrade(id: string, exitPrice: number): Promise<TradePost>;
  /** Marca o desmarca "Me gusta". Devuelve el nuevo total. */
  setLike(tradeId: string, username: string, like: boolean): Promise<number>;
  listComments(tradeId: string): Promise<Comment[]>;
  addComment(tradeId: string, username: string, body: string): Promise<Comment>;
  listCommunityPosts(limit: number): Promise<FeedItem[]>;
  addCommunityPost(item: FeedItem): Promise<FeedItem>;
  saveFeedItems(items: FeedItem[]): Promise<void>;
  saveSnapshots(quotes: AssetQuote[]): Promise<void>;
}

export const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

export function defaultTrader(username: string): Trader {
  const colors = ["#3B82F6", "#10B981", "#F59E0B", "#A855F7", "#EC4899", "#06B6D4", "#F97316"];
  let h = 0;
  for (const c of username) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return {
    username,
    displayName: username,
    bio: "Nuevo en Inversum. Cartera simulada.",
    style: "SWING",
    avatarColor: colors[h % colors.length],
    portfolioType: "SIMULATED",
    followers: 0,
    joinedAt: new Date().toISOString(),
  };
}
