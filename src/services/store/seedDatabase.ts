// Siembra la base de datos (usada por prisma/seed.ts y por la auto-siembra
// cuando la BD está vacía en el primer arranque).
import { Prisma, type PrismaClient } from "@prisma/client";
import type { AssetQuote, TradePost } from "@/lib/types";
import { ASSETS, ASSET_MAP } from "@/lib/assets";
import { simPriceAt } from "../providers/mockLiveProvider";
import { generateSeed } from "../social/seedData";
import { generateNetworkSeed, OFFICIAL, type SeedPost } from "../social/networkSeed";

export async function seedDatabase(db: PrismaClient, quotes: Record<string, AssetQuote> = {}) {
  const now = Date.now();
  const anchors: Record<string, number> = {};
  for (const [sym, q] of Object.entries(quotes)) {
    const def = ASSET_MAP[sym];
    if (def) anchors[sym] = q.price / simPriceAt(def, now);
  }
  const seed = generateSeed(now, anchors);

  await db.asset.createMany({
    data: ASSETS.map((a) => ({ symbol: a.symbol, name: a.name, sector: a.sector, assetClass: a.assetClass, marketCap: a.marketCap })),
    skipDuplicates: true,
  });

  const idByUsername = new Map<string, string>();
  for (const t of seed.traders) {
    const u = await db.user.upsert({
      where: { username: t.username },
      update: {},
      create: {
        username: t.username,
        displayName: t.displayName,
        bio: t.bio,
        style: t.style,
        avatarColor: t.avatarColor,
        portfolioType: t.portfolioType,
        followersSeed: t.followers,
        createdAt: new Date(t.joinedAt),
      },
    });
    idByUsername.set(t.username, u.id);
  }

  await db.tradePost.createMany({
    data: seed.trades.map((t) => ({
      id: t.id,
      userId: idByUsername.get(t.username)!,
      symbol: t.symbol,
      side: t.side,
      entryPrice: t.entryPrice,
      allocationPct: t.allocationPct,
      thesis: t.thesis,
      horizon: t.horizon,
      status: t.status,
      exitPrice: t.exitPrice ?? null,
      openedAt: new Date(t.openedAt),
      closedAt: t.closedAt ? new Date(t.closedAt) : null,
    })),
    skipDuplicates: true,
  });

  await db.comment.createMany({
    data: seed.comments.map((c) => ({
      id: c.id,
      tradeId: c.tradeId,
      userId: idByUsername.get(c.username)!,
      body: c.body,
      createdAt: new Date(c.createdAt),
    })),
    skipDuplicates: true,
  });

  return { traders: seed.traders.length, trades: seed.trades.length, comments: seed.comments.length };
}

/** Crea la cuenta oficial (idempotente) y devuelve su id. */
async function ensureOfficial(db: PrismaClient) {
  const u = await db.user.upsert({
    where: { username: OFFICIAL.username },
    update: { isOfficial: true },
    create: { username: OFFICIAL.username, displayName: OFFICIAL.displayName, bio: OFFICIAL.bio, style: "VALUE", followersSeed: 1200, isOfficial: true, createdAt: new Date(Date.now() - 400 * 86_400_000) },
  });
  return u.id;
}

/** Inserta publicaciones de ejemplo (autores por nombre de usuario). Ignora autores desconocidos. */
export async function insertSeedPosts(db: PrismaClient, posts: SeedPost[], idByUsername: Map<string, string>) {
  const data = (list: SeedPost[]) =>
    list
      .filter((p) => idByUsername.has(p.author))
      .map((p) => ({
        id: p.id,
        authorId: idByUsername.get(p.author)!,
        body: p.body,
        attachment: p.attachment ? (p.attachment as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
        repostOfId: p.repostOfId,
        createdAt: p.createdAt,
      }));
  // Primero los originales y después reposts/citas (clave foránea a la original).
  await db.post.createMany({ data: data(posts.filter((p) => !p.repostOfId)), skipDuplicates: true });
  await db.post.createMany({ data: data(posts.filter((p) => p.repostOfId)), skipDuplicates: true });
}

/**
 * Siembra la red social (publicaciones, Me gusta, comentarios y seguimientos)
 * sobre una base ya inicializada. Se ejecuta cuando no hay ninguna publicación.
 */
export async function seedNetwork(db: PrismaClient, quotes: Record<string, AssetQuote> = {}) {
  const now = Date.now();
  await ensureOfficial(db);
  const users = await db.user.findMany({ select: { id: true, username: true } });
  const idByUsername = new Map(users.map((u) => [u.username, u.id]));
  const rows = await db.tradePost.findMany({ orderBy: { openedAt: "desc" }, take: 80, include: { user: { select: { username: true } } } });
  const trades = rows.map((t) => ({ id: t.id, username: t.user.username, openedAt: t.openedAt.toISOString() }) as TradePost);
  const anchors: Record<string, number> = {};
  for (const [sym, q] of Object.entries(quotes)) {
    const def = ASSET_MAP[sym];
    if (def) anchors[sym] = q.price / simPriceAt(def, now);
  }
  const priceAt = (symbol: string, t: number) => (ASSET_MAP[symbol] ? simPriceAt(ASSET_MAP[symbol], t) * (anchors[symbol] ?? 1) : null);
  const seed = generateNetworkSeed(now, trades, [], priceAt);

  await insertSeedPosts(db, seed.posts, idByUsername);
  await db.postLike.createMany({
    data: seed.likes.filter((l) => idByUsername.has(l.username)).map((l) => ({ postId: l.postId, userId: idByUsername.get(l.username)! })),
    skipDuplicates: true,
  });
  const comment = (c: (typeof seed.comments)[number]) => ({ id: c.id, postId: c.postId, authorId: idByUsername.get(c.author)!, parentId: c.parentId, body: c.body, createdAt: c.createdAt });
  const valid = seed.comments.filter((c) => idByUsername.has(c.author));
  await db.postComment.createMany({ data: valid.filter((c) => !c.parentId).map(comment), skipDuplicates: true });
  await db.postComment.createMany({ data: valid.filter((c) => c.parentId).map(comment), skipDuplicates: true });
  await db.follow.createMany({
    data: seed.follows.filter(([a, b]) => idByUsername.has(a) && idByUsername.has(b)).map(([a, b]) => ({ followerId: idByUsername.get(a)!, followingId: idByUsername.get(b)! })),
    skipDuplicates: true,
  });
  return { posts: seed.posts.length };
}
