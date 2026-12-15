// Red social en memoria (fallback sin base de datos). Comparte los perfiles con
// MemoryStore para que operaciones, publicaciones y mensajes sean coherentes.
import type {
  ConversationView,
  Me,
  MessageView,
  PostCommentView,
  PostView,
  ProfileView,
  PublicUser,
  ShareAttachment,
  UserSettings,
  Attachment,
} from "@/lib/social";
import { DEFAULT_SETTINGS } from "@/lib/social";
import type { Trader } from "@/lib/types";
import { PERSONAS } from "../social/seedData";
import { OFFICIAL, type NetworkSeed } from "../social/networkSeed";
import type { AuthRecord, NetworkStore, NewAccount, NewPost, PostQuery, ProfilePatch } from "./networkTypes";
import { NetworkError } from "./networkTypes";
import { defaultTrader } from "./types";

interface Extra {
  email: string | null;
  passwordHash: string | null;
  avatarSeed: string | null;
  settings: UserSettings;
  isDemo: boolean;
  isOfficial: boolean;
}
interface MemPost {
  id: string;
  author: string;
  body: string;
  attachment: Attachment | null;
  repostOfId: string | null;
  createdAt: number;
}
interface MemComment {
  id: string;
  postId: string;
  author: string;
  parentId: string | null;
  body: string;
  createdAt: number;
}
interface MemConv {
  id: string;
  members: [string, string];
  lastRead: Map<string, number>;
  lastMessageAt: number;
  messages: MessageView[];
}

const SAMPLE = new Set(PERSONAS.map((p) => p.username));
const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export class MemoryNetwork implements NetworkStore {
  private extras = new Map<string, Extra>();
  private follows = new Set<string>();
  private posts: MemPost[] = [];
  private likes = new Map<string, Set<string>>();
  private bookmarks = new Map<string, Map<string, number>>();
  private comments: MemComment[] = [];
  private convs = new Map<string, MemConv>();

  constructor(private traders: Map<string, Trader>) {}

  load(seed: NetworkSeed) {
    if (!this.traders.has(OFFICIAL.username)) {
      this.traders.set(OFFICIAL.username, { ...defaultTrader(OFFICIAL.username), displayName: OFFICIAL.displayName, bio: OFFICIAL.bio, followers: 1200, joinedAt: new Date(Date.now() - 400 * 86_400_000).toISOString() });
      this.extras.set(OFFICIAL.username, { email: null, passwordHash: null, avatarSeed: null, settings: DEFAULT_SETTINGS, isDemo: false, isOfficial: true });
    }
    this.posts = seed.posts.map((p) => ({ ...p, createdAt: p.createdAt.getTime() })).sort((a, b) => b.createdAt - a.createdAt);
    for (const l of seed.likes) this.likeSet(l.postId).add(l.username);
    this.comments = seed.comments.map((c) => ({ ...c, createdAt: c.createdAt.getTime() }));
    for (const [a, b] of seed.follows) this.follows.add(`${a}>${b}`);
  }

  // ─── Utilidades ────────────────────────────────────────────────────────────
  private likeSet(id: string) {
    let s = this.likes.get(id);
    if (!s) this.likes.set(id, (s = new Set()));
    return s;
  }
  private extra(username: string): Extra {
    return this.extras.get(username) ?? { email: null, passwordHash: null, avatarSeed: null, settings: DEFAULT_SETTINGS, isDemo: false, isOfficial: false };
  }
  private requireUser(username: string) {
    const t = this.traders.get(username);
    if (!t) throw new NetworkError("user_not_found", 404);
    return t;
  }
  private followingOf(username: string) {
    const out: string[] = [];
    for (const f of this.follows) {
      const [a, b] = f.split(">");
      if (a === username) out.push(b);
    }
    return out;
  }
  private followersOf(username: string) {
    const out: string[] = [];
    for (const f of this.follows) {
      const [a, b] = f.split(">");
      if (b === username) out.push(a);
    }
    return out;
  }
  private pub(username: string): PublicUser {
    const t = this.traders.get(username) ?? defaultTrader(username);
    const x = this.extra(username);
    return {
      username: t.username,
      displayName: t.displayName,
      bio: t.bio,
      style: t.style,
      avatarSeed: x.avatarSeed ?? t.username,
      portfolioType: t.portfolioType,
      followers: t.followers,
      following: this.followingOf(username).length,
      joinedAt: t.joinedAt,
      isOfficial: x.isOfficial || undefined,
      isSample: SAMPLE.has(username) || undefined,
    };
  }
  private view(p: MemPost, viewer?: string, depth = 0): PostView {
    const likes = this.likes.get(p.id);
    const reposts = this.posts.filter((x) => x.repostOfId === p.id);
    const orig = p.repostOfId ? this.posts.find((x) => x.id === p.repostOfId) : undefined;
    return {
      id: p.id,
      author: this.pub(p.author),
      body: p.body,
      attachment: p.attachment,
      createdAt: new Date(p.createdAt).toISOString(),
      likeCount: likes?.size ?? 0,
      commentCount: this.comments.filter((c) => c.postId === p.id).length,
      repostCount: reposts.length,
      liked: !!viewer && !!likes?.has(viewer),
      saved: !!viewer && !!this.bookmarks.get(viewer)?.has(p.id),
      reposted: !!viewer && reposts.some((x) => x.author === viewer && !x.body),
      repostOf: p.repostOfId ? (orig && depth === 0 ? this.view(orig, viewer, 1) : null) : undefined,
    };
  }
  private me(username: string): Me {
    const x = this.extra(username);
    return { ...this.pub(username), email: x.email, isDemo: x.isDemo, settings: x.settings, followingList: this.followingOf(username) };
  }

  // ─── Cuentas ───────────────────────────────────────────────────────────────
  async findAuth(login: string): Promise<AuthRecord | null> {
    const l = login.toLowerCase();
    if (this.traders.has(l)) return { username: l, passwordHash: this.extra(l).passwordHash };
    for (const [u, x] of this.extras) if (x.email && x.email === l) return { username: u, passwordHash: x.passwordHash };
    return null;
  }
  async createAccount(a: NewAccount) {
    if (this.traders.has(a.username)) throw new NetworkError("username_taken", 409);
    if (a.email && [...this.extras.values()].some((x) => x.email === a.email)) throw new NetworkError("email_taken", 409);
    this.traders.set(a.username, { ...defaultTrader(a.username), displayName: a.displayName, bio: "" });
    this.extras.set(a.username, { email: a.email, passwordHash: a.passwordHash, avatarSeed: null, settings: a.settings, isDemo: a.isDemo, isOfficial: false });
    return this.me(a.username);
  }
  async getMe(username: string) {
    return this.traders.has(username) && this.extras.has(username) ? this.me(username) : null;
  }
  async updateMe(username: string, patch: ProfilePatch) {
    const t = this.requireUser(username);
    const x = this.extra(username);
    if (patch.displayName != null) t.displayName = patch.displayName;
    if (patch.bio != null) t.bio = patch.bio;
    if (patch.style) t.style = patch.style;
    this.extras.set(username, { ...x, avatarSeed: patch.avatarSeed ?? x.avatarSeed, settings: patch.settings ?? x.settings });
    return this.me(username);
  }
  async getProfile(username: string, viewer?: string): Promise<ProfileView | null> {
    if (!this.traders.has(username)) return null;
    const x = this.extra(username);
    const followsYou = !!viewer && this.follows.has(`${username}>${viewer}`);
    return {
      ...this.pub(username),
      isFollowing: !!viewer && this.follows.has(`${viewer}>${username}`),
      followsYou,
      canMessage: !!viewer && viewer !== username && (x.settings.dmPolicy === "everyone" || followsYou),
      posts: this.posts.filter((p) => p.author === username).length,
    };
  }
  async searchUsers(q: string, limit: number) {
    const s = q.toLowerCase();
    return [...this.traders.values()]
      .filter((t) => !this.extra(t.username).isDemo && (t.username.includes(s) || t.displayName.toLowerCase().includes(s)))
      .sort((a, b) => b.followers - a.followers)
      .slice(0, limit)
      .map((t) => this.pub(t.username));
  }
  async setFollow(viewer: string, target: string, on: boolean) {
    const t = this.requireUser(target);
    this.requireUser(viewer);
    if (viewer === target) throw new NetworkError("cannot_follow_self");
    const key = `${viewer}>${target}`;
    if (on && !this.follows.has(key)) {
      this.follows.add(key);
      t.followers += 1;
    } else if (!on && this.follows.delete(key)) {
      t.followers = Math.max(0, t.followers - 1);
    }
    return t.followers;
  }
  async listFollows(username: string, kind: "followers" | "following") {
    const list = kind === "followers" ? this.followersOf(username) : this.followingOf(username);
    return list.filter((u) => this.traders.has(u)).map((u) => this.pub(u));
  }

  // ─── Publicaciones ─────────────────────────────────────────────────────────
  async listPosts(q: PostQuery) {
    const before = q.before ? Date.parse(q.before) : Infinity;
    let list = this.posts.filter((p) => p.createdAt < before);
    if (q.feed === "following" && q.viewer) {
      const set = new Set([...this.followingOf(q.viewer), q.viewer]);
      list = list.filter((p) => set.has(p.author));
    } else if (q.feed === "user" && q.username) {
      list = list.filter((p) => p.author === q.username);
    } else if (q.feed === "charts" && q.username) {
      list = list.filter((p) => p.author === q.username && p.attachment?.kind === "chart");
    } else if (q.feed === "saved") {
      const saved = q.viewer ? this.bookmarks.get(q.viewer) : undefined;
      list = saved ? list.filter((p) => saved.has(p.id)).sort((a, b) => saved.get(b.id)! - saved.get(a.id)!) : [];
    } else if (q.feed === "symbol" && q.symbol) {
      const tag = `$${q.symbol}`.toLowerCase();
      list = list.filter((p) => p.body.toLowerCase().includes(tag) || (p.attachment?.kind === "chart" && p.attachment.symbol === q.symbol));
    }
    return list.slice(0, q.limit).map((p) => this.view(p, q.viewer));
  }
  async getPost(id: string, viewer?: string) {
    const p = this.posts.find((x) => x.id === id);
    return p ? this.view(p, viewer) : null;
  }
  async createPost(p: NewPost) {
    this.requireUser(p.author);
    if (p.repostOfId && !this.posts.some((x) => x.id === p.repostOfId)) throw new NetworkError("post_not_found", 404);
    if (p.id && this.posts.some((x) => x.id === p.id)) throw new NetworkError("duplicate", 409);
    const post: MemPost = { id: p.id ?? uid("p"), author: p.author, body: p.body, attachment: p.attachment, repostOfId: p.repostOfId ?? null, createdAt: (p.createdAt ?? new Date()).getTime() };
    this.posts.unshift(post);
    if (this.posts.length > 5000) this.posts.length = 5000;
    return this.view(post, p.author);
  }
  async deletePost(id: string, username: string) {
    const p = this.posts.find((x) => x.id === id);
    if (!p) throw new NetworkError("post_not_found", 404);
    if (p.author !== username) throw new NetworkError("forbidden", 403);
    this.posts = this.posts.filter((x) => x.id !== id);
    for (const x of this.posts) if (x.repostOfId === id && !x.body) x.repostOfId = null;
    this.posts = this.posts.filter((x) => !(x.repostOfId === null && !x.body && !x.attachment));
    this.comments = this.comments.filter((c) => c.postId !== id);
  }
  async setPostLike(id: string, username: string, on: boolean) {
    if (!this.posts.some((x) => x.id === id)) throw new NetworkError("post_not_found", 404);
    const s = this.likeSet(id);
    if (on) s.add(username);
    else s.delete(username);
    return s.size;
  }
  async setBookmark(id: string, username: string, on: boolean) {
    if (!this.posts.some((x) => x.id === id)) throw new NetworkError("post_not_found", 404);
    let m = this.bookmarks.get(username);
    if (!m) this.bookmarks.set(username, (m = new Map()));
    if (on) m.set(id, Date.now());
    else m.delete(id);
  }
  async setRepost(id: string, username: string, on: boolean) {
    if (!this.posts.some((x) => x.id === id)) throw new NetworkError("post_not_found", 404);
    const existing = this.posts.find((x) => x.repostOfId === id && x.author === username && !x.body);
    if (on && !existing) await this.createPost({ author: username, body: "", attachment: null, repostOfId: id });
    if (!on && existing) this.posts = this.posts.filter((x) => x !== existing);
    return this.posts.filter((x) => x.repostOfId === id).length;
  }
  async listPostComments(id: string): Promise<PostCommentView[]> {
    return this.comments
      .filter((c) => c.postId === id)
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((c) => ({ id: c.id, postId: c.postId, author: this.pub(c.author), parentId: c.parentId, body: c.body, createdAt: new Date(c.createdAt).toISOString() }));
  }
  async addPostComment(id: string, username: string, body: string, parentId: string | null, at?: Date) {
    if (!this.posts.some((x) => x.id === id)) throw new NetworkError("post_not_found", 404);
    if (parentId && !this.comments.some((c) => c.id === parentId && c.postId === id)) throw new NetworkError("comment_not_found", 404);
    const c: MemComment = { id: uid("pc"), postId: id, author: username, parentId, body, createdAt: (at ?? new Date()).getTime() };
    this.comments.push(c);
    return { id: c.id, postId: id, author: this.pub(username), parentId, body, createdAt: new Date(c.createdAt).toISOString() };
  }

  // ─── Mensajes directos ─────────────────────────────────────────────────────
  private convView(c: MemConv, username: string): ConversationView {
    const other = c.members[0] === username ? c.members[1] : c.members[0];
    const read = c.lastRead.get(username) ?? 0;
    return {
      id: c.id,
      other: this.pub(other),
      lastMessage: c.messages[c.messages.length - 1] ?? null,
      lastMessageAt: new Date(c.lastMessageAt).toISOString(),
      unread: c.messages.filter((m) => m.sender !== username && Date.parse(m.createdAt) > read).length,
    };
  }
  private conv(id: string, username: string) {
    const c = this.convs.get(id);
    if (!c || !c.members.includes(username)) throw new NetworkError("conversation_not_found", 404);
    return c;
  }
  async listConversations(username: string) {
    return [...this.convs.values()]
      .filter((c) => c.members.includes(username))
      .sort((a, b) => b.lastMessageAt - a.lastMessageAt)
      .map((c) => this.convView(c, username));
  }
  async openConversation(username: string, other: string) {
    this.requireUser(username);
    this.requireUser(other);
    for (const c of this.convs.values()) if (c.members.includes(username) && c.members.includes(other)) return c.id;
    const now = Date.now();
    const c: MemConv = { id: uid("cv"), members: [username, other], lastRead: new Map([[username, now], [other, now]]), lastMessageAt: now, messages: [] };
    this.convs.set(c.id, c);
    return c.id;
  }
  async getConversation(id: string, username: string) {
    const c = this.convs.get(id);
    if (!c || !c.members.includes(username)) return null;
    return { conversation: this.convView(c, username), messages: c.messages.slice(-300) };
  }
  async sendMessage(id: string, username: string, body: string, attachment: ShareAttachment | null, at?: Date) {
    const c = this.conv(id, username);
    const ts = (at ?? new Date()).getTime();
    const m: MessageView = { id: uid("m"), conversationId: id, sender: username, body, attachment, createdAt: new Date(ts).toISOString() };
    c.messages.push(m);
    c.messages.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    c.lastMessageAt = Math.max(c.lastMessageAt, ts);
    c.lastRead.set(username, Math.max(c.lastRead.get(username) ?? 0, ts));
    return m;
  }
  async markRead(id: string, username: string, at?: Date) {
    const c = this.conv(id, username);
    c.lastRead.set(username, (at ?? new Date()).getTime());
  }
  async unreadCount(username: string) {
    let n = 0;
    for (const c of this.convs.values()) if (c.members.includes(username)) n += this.convView(c, username).unread;
    return n;
  }
}
