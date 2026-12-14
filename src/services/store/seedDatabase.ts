// Siembra la base de datos (usada por prisma/seed.ts y por la auto-siembra
// cuando la BD está vacía en el primer arranque).
import type { PrismaClient } from "@prisma/client";
import type { AssetQuote } from "@/lib/types";
import { ASSETS, ASSET_MAP } from "@/lib/assets";
import { simPriceAt } from "../providers/mockLiveProvider";
import { generateSeed } from "../social/seedData";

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
