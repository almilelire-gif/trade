// Red social sobre PostgreSQL (Prisma): cuentas, publicaciones, interacciones y DMs.
import { Prisma, type PrismaClient } from "@prisma/client";
import type {
  Attachment,
  ConversationView,
  Me,
  MessageView,
  PostCommentView,
  PostView,
  ProfileView,
  PublicUser,
  ShareAttachment,
} from "@/lib/social";
import { sanitizeSettings } from "@/lib/social";
import type { TraderStyle } from "@/lib/types";
import { PERSONAS } from "../social/seedData";
import type { AuthRecord, NetworkStore, NewAccount, NewPost, PostQuery, ProfilePatch } from "./networkTypes";
import { NetworkError } from "./networkTypes";
import { defaultTrader } from "./types";

const SAMPLE = new Set(PERSONAS.map((p) => p.username));

const userInclude = { _count: { select: { followers: true, following: true } } } satisfies Prisma.UserInclude;
type DbUser = Prisma.UserGetPayload<{ include: typeof userInclude }>;

const countSelect = { _count: { select: { likes: true, comments: true, reposts: true } } } as const;
const postInclude = {
  author: { include: userInclude },
  ...countSelect,
  repostOf: { include: { author: { include: userInclude }, ...countSelect } },
} satisfies Prisma.PostInclude;
type DbPost = Prisma.PostGetPayload<{ include: typeof postInclude }>;
type DbPostLite = Prisma.PostGetPayload<{ include: { author: { include: typeof userInclude } } & typeof countSelect }>;

function toPublic(u: DbUser): PublicUser {
  return {
    username: u.username,
    displayName: u.displayName,
    bio: u.bio,
    style: u.style as TraderStyle,
    avatarSeed: u.avatarSeed ?? u.username,
    portfolioType: u.portfolioType,
    followers: u.followersSeed + u._count.followers,
    following: u._count.following,
    joinedAt: u.createdAt.toISOString(),
    isOfficial: u.isOfficial || undefined,
    isSample: SAMPLE.has(u.username) || undefined,
  };
}

function isUnique(err: unknown) {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

interface Flags {
  liked: Set<string>;
  saved: Set<string>;
  reposted: Set<string>;
}

export class PrismaNetwork implements NetworkStore {
  private ids = new Map<string, string>();
  constructor(private db: PrismaClient) {}

  private async id(username: string): Promise<string> {
    const cached = this.ids.get(username);
    if (cached) return cached;
    const u = await this.db.user.findUnique({ where: { username }, select: { id: true } });
    if (!u) throw new NetworkError("user_not_found", 404);
    this.ids.set(username, u.id);
    return u.id;
  }

  private async me(username: string): Promise<Me | null> {
    const u = await this.db.user.findUnique({ where: { username }, include: { ...userInclude, following: { select: { following: { select: { username: true } } } } } });
    if (!u) return null;
    this.ids.set(username, u.id);
    return {
      ...toPublic(u),
      email: u.email,
      isDemo: u.isDemo,
      settings: sanitizeSettings(u.settings),
      followingList: u.following.map((f) => f.following.username),
    };
  }

  // ─── Cuentas ───────────────────────────────────────────────────────────────
  async findAuth(login: string): Promise<AuthRecord | null> {
    const l = login.toLowerCase();
    const u = await this.db.user.findFirst({ where: { OR: [{ username: l }, { email: l }] }, select: { username: true, passwordHash: true } });
    return u ?? null;
  }
  async createAccount(a: NewAccount) {
    const d = defaultTrader(a.username);
    try {
      await this.db.user.create({
        data: {
          username: a.username,
          displayName: a.displayName,
          bio: "",
          style: d.style,
          avatarColor: d.avatarColor,
          email: a.email,
          passwordHash: a.passwordHash,
          settings: a.settings as unknown as Prisma.InputJsonValue,
          isDemo: a.isDemo,
          lastSeenAt: new Date(),
        },
      });
    } catch (err) {
      if (isUnique(err)) {
        const target = String((err as Prisma.PrismaClientKnownRequestError).meta?.target ?? "");
        throw new NetworkError(target.includes("email") ? "email_taken" : "username_taken", 409);
      }
      throw err;
    }
    return (await this.me(a.username))!;
  }
  async getMe(username: string) {
    return this.me(username);
  }
  async updateMe(username: string, patch: ProfilePatch) {
    await this.db.user.update({
      where: { username },
      data: {
        displayName: patch.displayName,
        bio: patch.bio,
        style: patch.style,
        avatarSeed: patch.avatarSeed,
        settings: patch.settings ? (patch.settings as unknown as Prisma.InputJsonValue) : undefined,
        lastSeenAt: new Date(),
      },
    });
    return (await this.me(username))!;
  }
  async getProfile(username: string, viewer?: string): Promise<ProfileView | null> {
    const u = await this.db.user.findUnique({ where: { username }, include: { ...userInclude, _count: { select: { followers: true, following: true, posts: true } } } });
    if (!u) return null;
    let isFollowing = false;
    let followsYou = false;
    if (viewer && viewer !== username) {
      const vid = await this.id(viewer).catch(() => null);
      if (vid) {
        const rows = await this.db.follow.findMany({
          where: { OR: [{ followerId: vid, followingId: u.id }, { followerId: u.id, followingId: vid }] },
          select: { followerId: true },
        });
        isFollowing = rows.some((r) => r.followerId === vid);
        followsYou = rows.some((r) => r.followerId === u.id);
      }
    }
    const settings = sanitizeSettings(u.settings);
    return {
      ...toPublic(u),
      isFollowing,
      followsYou,
      canMessage: !!viewer && viewer !== username && (settings.dmPolicy === "everyone" || followsYou),
      posts: u._count.posts,
    };
  }
  async searchUsers(q: string, limit: number) {
    const rows = await this.db.user.findMany({
      where: {
        isDemo: false,
        OR: [{ username: { contains: q.toLowerCase() } }, { displayName: { contains: q, mode: "insensitive" } }],
      },
      include: userInclude,
      orderBy: { followersSeed: "desc" },
      take: limit,
    });
    return rows.map(toPublic);
  }
  async setFollow(viewer: string, target: string, on: boolean) {
    if (viewer === target) throw new NetworkError("cannot_follow_self");
    const [a, b] = await Promise.all([this.id(viewer), this.id(target)]);
    if (on) await this.db.follow.upsert({ where: { followerId_followingId: { followerId: a, followingId: b } }, update: {}, create: { followerId: a, followingId: b } });
    else await this.db.follow.deleteMany({ where: { followerId: a, followingId: b } });
    const u = await this.db.user.findUniqueOrThrow({ where: { id: b }, include: userInclude });
    return toPublic(u).followers;
  }
  async listFollows(username: string, kind: "followers" | "following") {
    const id = await this.id(username);
    if (kind === "followers") {
      const rows = await this.db.follow.findMany({ where: { followingId: id }, include: { follower: { include: userInclude } }, orderBy: { createdAt: "desc" }, take: 500 });
      return rows.map((r) => toPublic(r.follower));
    }
    const rows = await this.db.follow.findMany({ where: { followerId: id }, include: { following: { include: userInclude } }, orderBy: { createdAt: "desc" }, take: 500 });
    return rows.map((r) => toPublic(r.following));
  }

  // ─── Publicaciones ─────────────────────────────────────────────────────────
  private async flags(viewer: string | undefined, ids: string[]): Promise<Flags> {
    const empty: Flags = { liked: new Set(), saved: new Set(), reposted: new Set() };
    if (!viewer || !ids.length) return empty;
    const vid = await this.id(viewer).catch(() => null);
    if (!vid) return empty;
    const [likes, saves, reposts] = await Promise.all([
      this.db.postLike.findMany({ where: { userId: vid, postId: { in: ids } }, select: { postId: true } }),
      this.db.bookmark.findMany({ where: { userId: vid, postId: { in: ids } }, select: { postId: true } }),
      this.db.post.findMany({ where: { authorId: vid, body: "", repostOfId: { in: ids } }, select: { repostOfId: true } }),
    ]);
    return {
      liked: new Set(likes.map((l) => l.postId)),
      saved: new Set(saves.map((s) => s.postId)),
      reposted: new Set(reposts.map((r) => r.repostOfId!)),
    };
  }

  private lite(p: DbPostLite, f: Flags): PostView {
    return {
      id: p.id,
      author: toPublic(p.author),
      body: p.body,
      attachment: (p.attachment as Attachment | null) ?? null,
      createdAt: p.createdAt.toISOString(),
      likeCount: p._count.likes,
      commentCount: p._count.comments,
      repostCount: p._count.reposts,
      liked: f.liked.has(p.id),
      saved: f.saved.has(p.id),
      reposted: f.reposted.has(p.id),
      repostOf: p.repostOfId === null ? undefined : null,
    };
  }

  private async views(rows: DbPost[], viewer?: string): Promise<PostView[]> {
    const ids = new Set<string>();
    for (const r of rows) {
      ids.add(r.id);
      if (r.repostOf) ids.add(r.repostOf.id);
    }
    const f = await this.flags(viewer, [...ids]);
    return rows.map((r) => ({ ...this.lite(r, f), repostOf: r.repostOf ? this.lite(r.repostOf, f) : r.repostOfId ? null : undefined }));
  }

  async listPosts(q: PostQuery) {
    const where: Prisma.PostWhereInput = {};
    if (q.before) where.createdAt = { lt: new Date(q.before) };
    if (q.feed === "following" && q.viewer) {
      const vid = await this.id(q.viewer);
      const follows = await this.db.follow.findMany({ where: { followerId: vid }, select: { followingId: true } });
      where.authorId = { in: [vid, ...follows.map((f) => f.followingId)] };
    } else if ((q.feed === "user" || q.feed === "charts") && q.username) {
      where.author = { username: q.username };
      if (q.feed === "charts") where.attachment = { path: ["kind"], equals: "chart" };
    } else if (q.feed === "saved") {
      if (!q.viewer) return [];
      const vid = await this.id(q.viewer);
      const saved = await this.db.bookmark.findMany({ where: { userId: vid }, orderBy: { createdAt: "desc" }, take: q.limit, select: { postId: true } });
      const rows = await this.db.post.findMany({ where: { id: { in: saved.map((s) => s.postId) } }, include: postInclude });
      const order = new Map(saved.map((s, i) => [s.postId, i]));
      rows.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
      return this.views(rows, q.viewer);
    } else if (q.feed === "symbol" && q.symbol) {
      where.OR = [{ body: { contains: `$${q.symbol}`, mode: "insensitive" } }, { attachment: { path: ["symbol"], equals: q.symbol } }];
    }
    const rows = await this.db.post.findMany({ where, include: postInclude, orderBy: { createdAt: "desc" }, take: q.limit });
    return this.views(rows, q.viewer);
  }
  async getPost(id: string, viewer?: string) {
    const row = await this.db.post.findUnique({ where: { id }, include: postInclude });
    return row ? (await this.views([row], viewer))[0] : null;
  }
  async createPost(p: NewPost) {
    const authorId = await this.id(p.author);
    try {
      const row = await this.db.post.create({
        data: {
          id: p.id,
          authorId,
          body: p.body,
          attachment: p.attachment ? (p.attachment as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
          repostOfId: p.repostOfId ?? null,
          createdAt: p.createdAt,
        },
        include: postInclude,
      });
      return (await this.views([row], p.author))[0];
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2003") throw new NetworkError("post_not_found", 404);
      throw err;
    }
  }
  async deletePost(id: string, username: string) {
    const p = await this.db.post.findUnique({ where: { id }, select: { author: { select: { username: true } } } });
    if (!p) throw new NetworkError("post_not_found", 404);
    if (p.author.username !== username) throw new NetworkError("forbidden", 403);
    await this.db.$transaction([
      this.db.post.deleteMany({ where: { repostOfId: id, body: "", attachment: { equals: Prisma.DbNull } } }),
      this.db.post.delete({ where: { id } }),
    ]);
  }
  private async requirePost(id: string) {
    const p = await this.db.post.findUnique({ where: { id }, select: { id: true } });
    if (!p) throw new NetworkError("post_not_found", 404);
  }
  async setPostLike(id: string, username: string, on: boolean) {
    const [uidv] = await Promise.all([this.id(username), this.requirePost(id)]);
    if (on) await this.db.postLike.upsert({ where: { postId_userId: { postId: id, userId: uidv } }, update: {}, create: { postId: id, userId: uidv } });
    else await this.db.postLike.deleteMany({ where: { postId: id, userId: uidv } });
    return this.db.postLike.count({ where: { postId: id } });
  }
  async setBookmark(id: string, username: string, on: boolean) {
    const [uidv] = await Promise.all([this.id(username), this.requirePost(id)]);
    if (on) await this.db.bookmark.upsert({ where: { postId_userId: { postId: id, userId: uidv } }, update: {}, create: { postId: id, userId: uidv } });
    else await this.db.bookmark.deleteMany({ where: { postId: id, userId: uidv } });
  }
  async setRepost(id: string, username: string, on: boolean) {
    const [uidv] = await Promise.all([this.id(username), this.requirePost(id)]);
    const existing = await this.db.post.findFirst({ where: { authorId: uidv, repostOfId: id, body: "" }, select: { id: true } });
    if (on && !existing) await this.db.post.create({ data: { authorId: uidv, body: "", repostOfId: id, attachment: Prisma.DbNull } });
    if (!on && existing) await this.db.post.delete({ where: { id: existing.id } });
    return this.db.post.count({ where: { repostOfId: id } });
  }
  async listPostComments(id: string): Promise<PostCommentView[]> {
    const rows = await this.db.postComment.findMany({ where: { postId: id }, include: { author: { include: userInclude } }, orderBy: { createdAt: "asc" }, take: 500 });
    return rows.map((c) => ({ id: c.id, postId: c.postId, author: toPublic(c.author), parentId: c.parentId, body: c.body, createdAt: c.createdAt.toISOString() }));
  }
  async addPostComment(id: string, username: string, body: string, parentId: string | null, at?: Date) {
    const [authorId] = await Promise.all([this.id(username), this.requirePost(id)]);
    if (parentId) {
      const parent = await this.db.postComment.findUnique({ where: { id: parentId }, select: { postId: true } });
      if (!parent || parent.postId !== id) throw new NetworkError("comment_not_found", 404);
    }
    const c = await this.db.postComment.create({ data: { postId: id, authorId, parentId, body, createdAt: at }, include: { author: { include: userInclude } } });
    return { id: c.id, postId: id, author: toPublic(c.author), parentId, body, createdAt: c.createdAt.toISOString() };
  }

  // ─── Mensajes directos ─────────────────────────────────────────────────────
  private toMessage(m: { id: string; conversationId: string; body: string; attachment: Prisma.JsonValue; createdAt: Date; sender: { username: string } }): MessageView {
    return { id: m.id, conversationId: m.conversationId, sender: m.sender.username, body: m.body, attachment: (m.attachment as ShareAttachment | null) ?? null, createdAt: m.createdAt.toISOString() };
  }

  private async conversations(userId: string, onlyId?: string): Promise<ConversationView[]> {
    const rows = await this.db.conversationMember.findMany({
      where: { userId, conversationId: onlyId },
      include: {
        conversation: {
          include: {
            members: { where: { userId: { not: userId } }, include: { user: { include: userInclude } } },
            messages: { orderBy: { createdAt: "desc" }, take: 1, include: { sender: { select: { username: true } } } },
          },
        },
      },
      orderBy: { conversation: { lastMessageAt: "desc" } },
      take: 100,
    });
    const unread = await Promise.all(
      rows.map((r) => this.db.message.count({ where: { conversationId: r.conversationId, senderId: { not: userId }, createdAt: { gt: r.lastReadAt } } })),
    );
    return rows
      .filter((r) => r.conversation.members[0])
      .map((r, i) => ({
        id: r.conversationId,
        other: toPublic(r.conversation.members[0].user),
        lastMessage: r.conversation.messages[0] ? this.toMessage(r.conversation.messages[0]) : null,
        lastMessageAt: r.conversation.lastMessageAt.toISOString(),
        unread: unread[i],
      }));
  }

  async listConversations(username: string) {
    return this.conversations(await this.id(username));
  }
  async openConversation(username: string, other: string) {
    const [a, b] = await Promise.all([this.id(username), this.id(other)]);
    const existing = await this.db.conversation.findFirst({
      where: { AND: [{ members: { some: { userId: a } } }, { members: { some: { userId: b } } }] },
      select: { id: true },
    });
    if (existing) return existing.id;
    const c = await this.db.conversation.create({ data: { members: { create: [{ userId: a }, { userId: b }] } } });
    return c.id;
  }
  async getConversation(id: string, username: string) {
    const userId = await this.id(username);
    const [conversation] = await this.conversations(userId, id);
    if (!conversation) return null;
    const rows = await this.db.message.findMany({ where: { conversationId: id }, orderBy: { createdAt: "desc" }, take: 300, include: { sender: { select: { username: true } } } });
    return { conversation, messages: rows.reverse().map((m) => this.toMessage(m)) };
  }
  async sendMessage(id: string, username: string, body: string, attachment: ShareAttachment | null, at?: Date) {
    const senderId = await this.id(username);
    const member = await this.db.conversationMember.findUnique({ where: { conversationId_userId: { conversationId: id, userId: senderId } } });
    if (!member) throw new NetworkError("conversation_not_found", 404);
    const ts = at ?? new Date();
    const [m] = await this.db.$transaction([
      this.db.message.create({
        data: { conversationId: id, senderId, body, attachment: attachment ? (attachment as unknown as Prisma.InputJsonValue) : Prisma.DbNull, createdAt: ts },
        include: { sender: { select: { username: true } } },
      }),
      this.db.conversation.updateMany({ where: { id, lastMessageAt: { lt: ts } }, data: { lastMessageAt: ts } }),
      this.db.conversationMember.updateMany({ where: { conversationId: id, userId: senderId, lastReadAt: { lt: ts } }, data: { lastReadAt: ts } }),
    ]);
    return this.toMessage(m);
  }
  async markRead(id: string, username: string, at?: Date) {
    const userId = await this.id(username);
    await this.db.conversationMember.updateMany({ where: { conversationId: id, userId }, data: { lastReadAt: at ?? new Date() } });
  }
  async unreadCount(username: string) {
    const userId = await this.id(username).catch(() => null);
    if (!userId) return 0;
    const rows = await this.db.$queryRaw<{ n: bigint }[]>`
      SELECT COUNT(*)::bigint AS n
      FROM "Message" m
      JOIN "ConversationMember" cm ON cm."conversationId" = m."conversationId" AND cm."userId" = ${userId}
      WHERE m."senderId" <> ${userId} AND m."createdAt" > cm."lastReadAt"`;
    return Number(rows[0]?.n ?? 0);
  }
}
