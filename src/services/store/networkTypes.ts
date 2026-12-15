// Contrato del almacén de la red social (cuentas, publicaciones, interacciones y
// mensajes directos). Lo implementan la memoria (fallback) y PostgreSQL (Prisma).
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
  UserSettings,
} from "@/lib/social";
import type { TraderStyle } from "@/lib/types";

export interface AuthRecord {
  username: string;
  passwordHash: string | null;
}

export interface NewAccount {
  username: string;
  displayName: string;
  email: string | null;
  passwordHash: string | null;
  settings: UserSettings;
  isDemo: boolean;
}

export interface ProfilePatch {
  displayName?: string;
  bio?: string;
  style?: TraderStyle;
  avatarSeed?: string;
  settings?: UserSettings;
}

export type PostFeed = "all" | "following" | "user" | "saved" | "charts" | "symbol";

export interface PostQuery {
  feed: PostFeed;
  viewer?: string;
  username?: string;
  symbol?: string;
  /** Paginación: devuelve publicaciones anteriores a esta fecha ISO. */
  before?: string;
  limit: number;
}

export interface NewPost {
  /** Id fijo (solo para contenido sembrado; evita duplicados entre instancias). */
  id?: string;
  author: string;
  body: string;
  attachment: Attachment | null;
  repostOfId?: string | null;
  createdAt?: Date;
}

export interface NetworkStore {
  // Cuentas
  findAuth(login: string): Promise<AuthRecord | null>;
  createAccount(a: NewAccount): Promise<Me>;
  getMe(username: string): Promise<Me | null>;
  updateMe(username: string, patch: ProfilePatch): Promise<Me>;
  getProfile(username: string, viewer?: string): Promise<ProfileView | null>;
  searchUsers(q: string, limit: number): Promise<PublicUser[]>;
  setFollow(viewer: string, target: string, on: boolean): Promise<number>;
  listFollows(username: string, kind: "followers" | "following"): Promise<PublicUser[]>;

  // Publicaciones
  listPosts(q: PostQuery): Promise<PostView[]>;
  getPost(id: string, viewer?: string): Promise<PostView | null>;
  createPost(p: NewPost): Promise<PostView>;
  deletePost(id: string, username: string): Promise<void>;
  setPostLike(id: string, username: string, on: boolean): Promise<number>;
  setBookmark(id: string, username: string, on: boolean): Promise<void>;
  /** Repost simple (sin comentario). Devuelve el nuevo total de reposts. */
  setRepost(id: string, username: string, on: boolean): Promise<number>;
  listPostComments(id: string): Promise<PostCommentView[]>;
  addPostComment(id: string, username: string, body: string, parentId: string | null, at?: Date): Promise<PostCommentView>;

  // Mensajes directos
  listConversations(username: string): Promise<ConversationView[]>;
  /** Devuelve (o crea) la conversación entre dos usuarios. */
  openConversation(username: string, other: string): Promise<string>;
  getConversation(id: string, username: string): Promise<{ conversation: ConversationView; messages: MessageView[] } | null>;
  sendMessage(id: string, username: string, body: string, attachment: ShareAttachment | null, at?: Date): Promise<MessageView>;
  markRead(id: string, username: string, at?: Date): Promise<void>;
  unreadCount(username: string): Promise<number>;
}

export class NetworkError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
