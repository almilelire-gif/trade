// Almacén PostgreSQL vía Prisma (Neon / Supabase).
import type { PrismaClient, TradePost as DbTrade, User as DbUser } from "@prisma/client";
import type { AssetQuote, Comment, FeedItem, FeedTag, TradePost, Trader } from "@/lib/types";
import { ASSET_MAP } from "@/lib/assets";
import type { DataStore, NewTrade, TradeFilter } from "./types";
import { defaultTrader } from "./types";

function toTrader(u: DbUser & { _count?: { followers: number } }): Trader {
  return {
    username: u.username,
    displayName: u.displayName,
    bio: u.bio,
    style: u.style as Trader["style"],
    avatarColor: u.avatarColor,
    portfolioType: u.portfolioType,
    followers: u.followersSeed + (u._count?.followers ?? 0),
    joinedAt: u.createdAt.toISOString(),
  };
}

function toTrade(t: DbTrade & { user: { username: string }; _count?: { comments: number } }): TradePost {
  return {
    id: t.id,
    username: t.user.username,
    symbol: t.symbol,
    side: t.side,
    entryPrice: t.entryPrice,
    allocationPct: t.allocationPct,
    thesis: t.thesis,
    horizon: t.horizon,
    status: t.status,
    exitPrice: t.exitPrice,
    openedAt: t.openedAt.toISOString(),
    closedAt: t.closedAt?.toISOString() ?? null,
    commentCount: t._count?.comments ?? 0,
  };
}

const tradeInclude = { user: { select: { username: true } }, _count: { select: { comments: true } } } as const;

export class PrismaStore implements DataStore {
  readonly mode = "postgres" as const;
  constructor(private db: PrismaClient) {}

  async listTraders() {
    const users = await this.db.user.findMany({ include: { _count: { select: { followers: true } } } });
    return users.map(toTrader);
  }
  async getTrader(username: string) {
    const u = await this.db.user.findUnique({ where: { username }, include: { _count: { select: { followers: true } } } });
    return u ? toTrader(u) : null;
  }
  async ensureTrader(username: string) {
    const d = defaultTrader(username);
    const u = await this.db.user.upsert({
      where: { username },
      update: {},
      create: { username, displayName: d.displayName, bio: d.bio, style: d.style, avatarColor: d.avatarColor, portfolioType: d.portfolioType },
    });
    return toTrader(u);
  }
  async listTrades(f: TradeFilter = {}) {
    const rows = await this.db.tradePost.findMany({
      where: {
        symbol: f.symbol,
        status: f.status,
        user: f.username ? { username: f.username } : f.usernames ? { username: { in: f.usernames } } : undefined,
      },
      include: tradeInclude,
      orderBy: { openedAt: "desc" },
      take: f.limit ?? 1000,
    });
    return rows.map(toTrade);
  }
  async getTrade(id: string) {
    const t = await this.db.tradePost.findUnique({ where: { id }, include: tradeInclude });
    return t ? toTrade(t) : null;
  }
  async createTrade(input: NewTrade) {
    const user = await this.ensureTrader(input.username);
    const u = await this.db.user.findUniqueOrThrow({ where: { username: user.username } });
    const t = await this.db.tradePost.create({
      data: {
        userId: u.id,
        symbol: input.symbol,
        side: input.side,
        entryPrice: input.entryPrice,
        allocationPct: input.allocationPct,
        thesis: input.thesis,
        horizon: input.horizon,
      },
      include: tradeInclude,
    });
    return toTrade(t);
  }
  async closeTrade(id: string, exitPrice: number) {
    const existing = await this.db.tradePost.findUnique({ where: { id } });
    if (!existing) throw new Error("Operación no encontrada");
    if (existing.status === "CLOSED") throw new Error("La operación ya está cerrada");
    const t = await this.db.tradePost.update({
      where: { id },
      data: { status: "CLOSED", exitPrice, closedAt: new Date() },
      include: tradeInclude,
    });
    return toTrade(t);
  }
  async listComments(tradeId: string): Promise<Comment[]> {
    const rows = await this.db.comment.findMany({ where: { tradeId }, include: { user: { select: { username: true } } }, orderBy: { createdAt: "asc" } });
    return rows.map((c) => ({ id: c.id, tradeId: c.tradeId, username: c.user.username, body: c.body, createdAt: c.createdAt.toISOString() }));
  }
  async addComment(tradeId: string, username: string, body: string): Promise<Comment> {
    await this.ensureTrader(username);
    const u = await this.db.user.findUniqueOrThrow({ where: { username } });
    const c = await this.db.comment.create({ data: { tradeId, userId: u.id, body } });
    return { id: c.id, tradeId, username, body: c.body, createdAt: c.createdAt.toISOString() };
  }
  async listCommunityPosts(limit: number): Promise<FeedItem[]> {
    const rows = await this.db.feedItem.findMany({ where: { sourceType: "community" }, orderBy: { publishedAt: "desc" }, take: limit });
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      summary: r.summary,
      url: r.url,
      source: r.source,
      sourceType: "community",
      category: r.category as FeedItem["category"],
      tickers: r.tickers,
      tags: r.tags as FeedTag[],
      sentiment: r.sentiment as FeedItem["sentiment"],
      sentimentScore: r.sentimentScore,
      impact: r.impact as FeedItem["impact"],
      author: r.author ?? undefined,
      publishedAt: r.publishedAt.toISOString(),
      quality: "live",
    }));
  }
  async addCommunityPost(item: FeedItem) {
    await this.saveFeedItems([item]);
    return item;
  }
  async saveFeedItems(items: FeedItem[]) {
    if (!items.length) return;
    await this.db.feedItem.createMany({
      data: items.map((i) => ({
        id: i.id,
        title: i.title,
        summary: i.summary,
        url: i.url,
        source: i.source,
        sourceType: i.sourceType,
        category: i.category,
        tickers: i.tickers,
        tags: i.tags,
        sentiment: i.sentiment,
        sentimentScore: i.sentimentScore,
        impact: i.impact,
        author: i.author ?? null,
        quality: i.quality,
        publishedAt: new Date(i.publishedAt),
      })),
      skipDuplicates: true,
    });
  }
  async saveSnapshots(quotes: AssetQuote[]) {
    for (const q of quotes) {
      const def = ASSET_MAP[q.symbol];
      await this.db.asset.upsert({
        where: { symbol: q.symbol },
        update: { marketCap: q.marketCap },
        create: { symbol: q.symbol, name: q.name, sector: q.sector, assetClass: def?.assetClass ?? "stock", marketCap: q.marketCap },
      });
    }
    await this.db.marketSnapshot.createMany({
      data: quotes.map((q) => ({
        symbol: q.symbol,
        price: q.price,
        change1d: q.change1d,
        change1w: q.change1w,
        change1m: q.change1m,
        volume: q.volume,
        marketCap: q.marketCap,
        quality: q.quality,
        source: q.source,
      })),
    });
  }
}
