// Tipos compartidos entre servidor y cliente.

export type AssetClass = "stock" | "etf" | "index" | "crypto" | "forex" | "commodity" | "rate";

export type SectorId =
  | "tech"
  | "semis"
  | "finance"
  | "energy"
  | "health"
  | "crypto-l1"
  | "defi"
  | "macro";

/** Procedencia honesta del dato (inspirado en OpenTerminalUI). */
export type DataQuality = "live" | "delayed" | "cached" | "simulated";

export type MarketFilter = "all" | "stocks" | "crypto" | "macro";

export interface AssetDef {
  symbol: string;
  name: string;
  sector: SectorId;
  assetClass: AssetClass;
  /** Precio de referencia para el simulador cuando no hay datos reales. */
  refPrice: number;
  /** Capitalización aprox. en USD (o peso nominal para macro). */
  marketCap: number;
  /** Volumen medio diario aprox. en USD (base para Volumen Relativo). */
  avgVolume: number;
  /** Volatilidad anualizada aproximada (para el simulador). */
  vol: number;
  aliases: string[];
  coingeckoId?: string;
  binance?: string;
  yahoo?: string;
  finnhub?: string;
  /** Decimales a mostrar. */
  decimals?: number;
}

export interface AssetQuote {
  symbol: string;
  name: string;
  sector: SectorId;
  assetClass: AssetClass;
  price: number;
  change1d: number; // %
  change1w: number; // %
  change1m: number; // %
  volume: number; // USD 24h
  marketCap: number;
  relVolume: number; // x veces la media
  spark: number[]; // últimas ~24h
  history: number[]; // ~30 cierres diarios
  quality: DataQuality;
  source: string;
  updatedAt: string;
  decimals: number;
  /** Logo oficial cuando la fuente lo aporta (CoinGecko). */
  logo?: string;
}

export interface MarketSnapshot {
  quotes: AssetQuote[];
  generatedAt: string;
  sources: ProviderStatus[];
}

export interface ProviderStatus {
  id: string;
  label: string;
  ok: boolean;
  count: number;
  quality: DataQuality | "demo" | "live";
  message?: string;
}

export type FeedSourceType = "news" | "social" | "filing" | "community";
export type FeedCategory = "stocks" | "crypto" | "macro" | "general";
export type Sentiment = "bullish" | "bearish" | "neutral";
export type Impact = "high" | "medium" | "low";
export type FeedTag =
  | "HIGH_IMPACT"
  | "BULLISH"
  | "BEARISH"
  | "MACRO"
  | "EARNINGS"
  | "REGULATORY"
  | "M&A"
  | "CRYPTO";

export interface FeedItem {
  id: string;
  title: string;
  summary: string;
  url: string;
  source: string;
  sourceType: FeedSourceType;
  category: FeedCategory;
  tickers: string[];
  tags: FeedTag[];
  sentiment: Sentiment;
  sentimentScore: number; // -1..1
  impact: Impact;
  author?: string;
  publishedAt: string; // ISO
  /** Cuándo lo detectó el motor de noticias (si viene de él). */
  detectedAt?: string;
  quality: "live" | "demo";
}

export interface FeedResponse {
  items: FeedItem[];
  generatedAt: string;
  sources: ProviderStatus[];
}

// ─── Social ─────────────────────────────────────────────────────────────────

export type TraderStyle = "DAY_TRADER" | "SWING" | "VALUE" | "CRYPTO";
export type PortfolioType = "SIMULATED" | "SELF_REPORTED";
export type TradeSide = "BUY" | "SELL";
export type TradeHorizon = "INTRADAY" | "SWING" | "LONG_TERM";
export type TradeStatus = "OPEN" | "CLOSED";

export interface Trader {
  username: string;
  displayName: string;
  bio: string;
  style: TraderStyle;
  avatarColor: string;
  portfolioType: PortfolioType;
  followers: number;
  joinedAt: string;
}

export interface TradePost {
  id: string;
  username: string;
  symbol: string;
  side: TradeSide;
  entryPrice: number;
  allocationPct: number;
  thesis: string;
  horizon: TradeHorizon;
  status: TradeStatus;
  exitPrice?: number | null;
  openedAt: string;
  closedAt?: string | null;
  commentCount: number;
  likeCount: number;
}

/** Trade enriquecido con precio actual y P&L. */
export interface TradeView extends TradePost {
  currentPrice: number;
  pnlPct: number; // rentabilidad de la operación
  trader?: Pick<Trader, "displayName" | "avatarColor" | "portfolioType" | "style">;
}

export interface Comment {
  id: string;
  tradeId: string;
  username: string;
  body: string;
  createdAt: string;
}

export interface EquityPoint {
  t: string;
  v: number;
}

export interface TraderStats {
  totalReturn: number;
  return7d: number;
  return30d: number;
  winRate: number;
  maxDrawdown: number;
  favoriteAssets: string[];
  openPositions: number;
  closedTrades: number;
  totalTrades: number;
  equityCurve: EquityPoint[];
  allocation: { symbol: string; pct: number; side: TradeSide }[];
}

export interface TraderSummary extends Trader {
  stats: TraderStats;
}

export interface CommunityPostInput {
  username: string;
  body: string;
}
