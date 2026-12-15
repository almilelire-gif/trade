// Tipos compartidos (servidor + cliente) de la red social: cuentas, ajustes,
// publicaciones con tarjetas adjuntas y mensajes directos.
import type { Impact, PortfolioType, Sentiment, TradeView, TraderStyle } from "./types";

export type Lang = "es" | "en";
export const LANGS: { id: Lang; label: string }[] = [
  { id: "es", label: "Español" },
  { id: "en", label: "English" },
];

export type Currency = "USD" | "EUR";
export type FeedSensitivity = "all" | "medium" | "high";
export type LiveMode = "realtime" | "normal" | "manual";
export type DmPolicy = "everyone" | "following";

export interface UserSettings {
  lang: Lang;
  currency: Currency;
  /** Qué noticias se muestran por defecto: todas, impacto medio/alto o solo alto. */
  feedSensitivity: FeedSensitivity;
  /** Frecuencia de actualización del feed y del mercado. */
  liveMode: LiveMode;
  /** Avisos emergentes de noticias de alto impacto sobre tus favoritos. */
  newsAlerts: boolean;
  /** Quién puede escribirte por mensaje directo. */
  dmPolicy: DmPolicy;
  /** Tarjetas más compactas en el feed. */
  compact: boolean;
}

export const DEFAULT_SETTINGS: UserSettings = {
  lang: "es",
  currency: "USD",
  feedSensitivity: "all",
  liveMode: "realtime",
  newsAlerts: true,
  dmPolicy: "everyone",
  compact: false,
};

const ENUMS: { [K in keyof UserSettings]?: readonly string[] } = {
  lang: ["es", "en"],
  currency: ["USD", "EUR"],
  feedSensitivity: ["all", "medium", "high"],
  liveMode: ["realtime", "normal", "manual"],
  dmPolicy: ["everyone", "following"],
};

/** Normaliza ajustes llegados de la red o de la base de datos (descarta valores desconocidos). */
export function sanitizeSettings(raw: unknown, base: UserSettings = DEFAULT_SETTINGS): UserSettings {
  const out: UserSettings = { ...base };
  if (!raw || typeof raw !== "object") return out;
  const r = raw as Record<string, unknown>;
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof UserSettings)[]) {
    const v = r[key];
    if (v === undefined) continue;
    const allowed = ENUMS[key];
    if (allowed) {
      if (typeof v === "string" && allowed.includes(v)) (out as unknown as Record<string, unknown>)[key] = v;
    } else if (typeof v === "boolean") {
      (out as unknown as Record<string, unknown>)[key] = v;
    }
  }
  return out;
}

export interface PublicUser {
  username: string;
  displayName: string;
  bio: string;
  style: TraderStyle;
  avatarSeed: string;
  portfolioType: PortfolioType;
  followers: number;
  following: number;
  joinedAt: string;
  isOfficial?: boolean;
  /** Perfiles de ejemplo creados por la plataforma (no son personas reales). */
  isSample?: boolean;
}

export interface ProfileView extends PublicUser {
  isFollowing: boolean;
  followsYou: boolean;
  canMessage: boolean;
  posts: number;
}

export interface Me extends PublicUser {
  email: string | null;
  isDemo: boolean;
  settings: UserSettings;
  followingList: string[];
}

// ─── Tarjetas adjuntas ───────────────────────────────────────────────────────

export interface NewsAttachment {
  kind: "news";
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  tickers: string[];
  sentiment?: Sentiment;
  impact?: Impact;
  demo?: boolean;
}
export interface TradeAttachment {
  kind: "trade";
  tradeId: string;
}
export interface ChartAttachment {
  kind: "chart";
  symbol: string;
  /** Precio y variación en el momento de publicar. */
  price: number;
  change1d: number;
  range: "24h" | "1m";
}
export interface TickerAttachment {
  kind: "ticker";
  symbol: string;
}
export interface PostAttachment {
  kind: "post";
  postId: string;
}

/** Lo que se puede adjuntar a una publicación. */
export type Attachment = NewsAttachment | TradeAttachment | ChartAttachment;
/** Lo que se puede compartir por mensaje directo. */
export type ShareAttachment = Attachment | TickerAttachment | PostAttachment;

export interface PostView {
  id: string;
  author: PublicUser;
  body: string;
  attachment: Attachment | null;
  /** Operación resuelta con precio actual (si attachment.kind === "trade"). */
  trade?: TradeView | null;
  createdAt: string;
  likeCount: number;
  commentCount: number;
  repostCount: number;
  liked: boolean;
  saved: boolean;
  reposted: boolean;
  /** Publicación original (repost o cita). null si se borró. */
  repostOf?: PostView | null;
}

export interface PostCommentView {
  id: string;
  postId: string;
  author: PublicUser;
  parentId: string | null;
  body: string;
  createdAt: string;
}

export interface MessageView {
  id: string;
  conversationId: string;
  sender: string;
  body: string;
  attachment: ShareAttachment | null;
  createdAt: string;
}

export interface ConversationView {
  id: string;
  other: PublicUser;
  lastMessage: MessageView | null;
  lastMessageAt: string;
  unread: number;
}

export const POST_MAX = 500;
export const MESSAGE_MAX = 1000;
export const COMMENT_MAX = 500;

/** Extrae los $TICKER mencionados en un texto. */
export function cashtags(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/\$([A-Za-z][A-Za-z0-9.]{0,9})/g)) out.add(m[1].toUpperCase());
  return Array.from(out);
}

function isStr(v: unknown, max = 600): v is string {
  return typeof v === "string" && v.length <= max;
}

/** Valida una tarjeta adjunta recibida del cliente. Devuelve null si no es válida. */
export function parseAttachment(raw: unknown, allowShare = false): ShareAttachment | null {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as Record<string, unknown>;
  switch (a.kind) {
    case "news":
      if (!isStr(a.id, 200) || !isStr(a.title, 400) || !isStr(a.source, 120) || !isStr(a.url, 1000) || !isStr(a.publishedAt, 40)) return null;
      if (a.url && !/^(https?:\/\/|\/)/.test(a.url)) return null;
      return {
        kind: "news",
        id: a.id,
        title: a.title,
        source: a.source,
        url: a.url,
        publishedAt: a.publishedAt,
        tickers: Array.isArray(a.tickers) ? a.tickers.filter((t): t is string => isStr(t, 12)).slice(0, 6) : [],
        sentiment: a.sentiment === "bullish" || a.sentiment === "bearish" || a.sentiment === "neutral" ? a.sentiment : undefined,
        impact: a.impact === "high" || a.impact === "medium" || a.impact === "low" ? a.impact : undefined,
        demo: a.demo === true || undefined,
      };
    case "trade":
      return isStr(a.tradeId, 60) ? { kind: "trade", tradeId: a.tradeId } : null;
    case "chart":
      if (!isStr(a.symbol, 12)) return null;
      return {
        kind: "chart",
        symbol: a.symbol.toUpperCase(),
        price: Number.isFinite(a.price) ? Number(a.price) : 0,
        change1d: Number.isFinite(a.change1d) ? Number(a.change1d) : 0,
        range: a.range === "1m" ? "1m" : "24h",
      };
    case "ticker":
      return allowShare && isStr(a.symbol, 12) ? { kind: "ticker", symbol: a.symbol.toUpperCase() } : null;
    case "post":
      return allowShare && isStr(a.postId, 60) ? { kind: "post", postId: a.postId } : null;
    default:
      return null;
  }
}
