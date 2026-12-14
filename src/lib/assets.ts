import type { AssetDef, MarketFilter, SectorId } from "./types";

// Universo inicial de 47 activos reales. Los precios de referencia son aproximados
// y SOLO se usan por el simulador cuando no hay datos en vivo (etiquetado "SIMULADO").

const B = 1e9;

type Row = [
  symbol: string,
  name: string,
  sector: SectorId,
  cls: AssetDef["assetClass"],
  refPrice: number,
  mcapB: number,
  avgVolB: number,
  vol: number,
  aliases: string[],
  extra?: Partial<AssetDef>,
];

const rows: Row[] = [
  // ── Tecnología ──
  ["AAPL", "Apple", "tech", "stock", 270, 4000, 12, 0.26, ["Apple", "iPhone"]],
  ["MSFT", "Microsoft", "tech", "stock", 480, 3600, 10, 0.24, ["Microsoft", "Azure"]],
  ["GOOGL", "Alphabet", "tech", "stock", 300, 3600, 8, 0.3, ["Alphabet", "Google", "YouTube"]],
  ["AMZN", "Amazon", "tech", "stock", 230, 2450, 10, 0.3, ["Amazon", "AWS"]],
  ["META", "Meta Platforms", "tech", "stock", 650, 1650, 9, 0.36, ["Meta Platforms", "Facebook", "Instagram"]],
  ["TSLA", "Tesla", "tech", "stock", 430, 1430, 35, 0.6, ["Tesla", "Elon Musk"]],
  ["NFLX", "Netflix", "tech", "stock", 105, 450, 4, 0.34, ["Netflix"]],
  ["ORCL", "Oracle", "tech", "stock", 200, 570, 5, 0.4, ["Oracle"]],
  ["CRM", "Salesforce", "tech", "stock", 240, 230, 1.8, 0.32, ["Salesforce"]],
  ["ADBE", "Adobe", "tech", "stock", 340, 145, 1.3, 0.32, ["Adobe"]],
  // ── Semiconductores ──
  ["NVDA", "NVIDIA", "semis", "stock", 180, 4400, 35, 0.48, ["Nvidia", "Jensen Huang"]],
  ["AVGO", "Broadcom", "semis", "stock", 360, 1700, 8, 0.45, ["Broadcom"]],
  ["TSM", "TSMC", "semis", "stock", 290, 1500, 4, 0.38, ["TSMC", "Taiwan Semiconductor"]],
  ["AMD", "AMD", "semis", "stock", 220, 360, 10, 0.52, ["Advanced Micro Devices"]],
  ["ASML", "ASML", "semis", "stock", 1050, 410, 1.6, 0.4, ["ASML"]],
  ["MU", "Micron", "semis", "stock", 240, 270, 5, 0.55, ["Micron"]],
  ["QCOM", "Qualcomm", "semis", "stock", 170, 185, 1.5, 0.36, ["Qualcomm"]],
  ["INTC", "Intel", "semis", "stock", 38, 170, 3, 0.55, ["Intel"]],
  // ── Finanzas ──
  ["BRK.B", "Berkshire Hathaway", "finance", "stock", 500, 1080, 2, 0.18, ["Berkshire", "Warren Buffett"], { yahoo: "BRK-B", finnhub: "BRK.B" }],
  ["JPM", "JPMorgan Chase", "finance", "stock", 310, 850, 2.8, 0.24, ["JPMorgan", "JP Morgan", "Jamie Dimon"]],
  ["V", "Visa", "finance", "stock", 340, 660, 2.5, 0.2, ["Visa Inc"]],
  ["MA", "Mastercard", "finance", "stock", 560, 510, 1.8, 0.22, ["Mastercard"]],
  ["BAC", "Bank of America", "finance", "stock", 52, 390, 2, 0.26, ["Bank of America", "BofA"]],
  ["GS", "Goldman Sachs", "finance", "stock", 820, 250, 2, 0.3, ["Goldman Sachs", "Goldman"]],
  // ── Energía ──
  ["XOM", "ExxonMobil", "energy", "stock", 117, 500, 2, 0.24, ["Exxon", "ExxonMobil"]],
  ["CVX", "Chevron", "energy", "stock", 152, 300, 1.3, 0.25, ["Chevron"]],
  ["COP", "ConocoPhillips", "energy", "stock", 90, 112, 0.6, 0.3, ["ConocoPhillips"]],
  ["OXY", "Occidental", "energy", "stock", 42, 42, 0.5, 0.34, ["Occidental Petroleum"]],
  // ── Salud ──
  ["LLY", "Eli Lilly", "health", "stock", 1050, 940, 3.5, 0.32, ["Eli Lilly", "Lilly", "Zepbound", "Mounjaro"]],
  ["JNJ", "Johnson & Johnson", "health", "stock", 205, 495, 1.6, 0.17, ["Johnson & Johnson", "J&J"]],
  ["UNH", "UnitedHealth", "health", "stock", 330, 300, 3, 0.4, ["UnitedHealth"]],
  ["NVO", "Novo Nordisk", "health", "stock", 48, 215, 1.5, 0.45, ["Novo Nordisk", "Wegovy", "Ozempic"]],
  ["PFE", "Pfizer", "health", "stock", 25, 142, 1.2, 0.24, ["Pfizer"]],
  ["MRNA", "Moderna", "health", "stock", 26, 10, 0.5, 0.65, ["Moderna"]],
  // ── Cripto Layer 1 ──
  ["BTC", "Bitcoin", "crypto-l1", "crypto", 90000, 1800, 45, 0.5, ["Bitcoin"], { coingeckoId: "bitcoin", binance: "BTCUSDT", decimals: 0 }],
  ["ETH", "Ethereum", "crypto-l1", "crypto", 3100, 375, 25, 0.65, ["Ethereum", "Ether"], { coingeckoId: "ethereum", binance: "ETHUSDT" }],
  ["BNB", "BNB", "crypto-l1", "crypto", 880, 122, 1.5, 0.5, ["Binance Coin"], { coingeckoId: "binancecoin", binance: "BNBUSDT" }],
  ["XRP", "XRP", "crypto-l1", "crypto", 2.0, 120, 3.5, 0.8, ["Ripple"], { coingeckoId: "ripple", binance: "XRPUSDT", decimals: 4 }],
  ["SOL", "Solana", "crypto-l1", "crypto", 135, 75, 4, 0.8, ["Solana"], { coingeckoId: "solana", binance: "SOLUSDT" }],
  ["ADA", "Cardano", "crypto-l1", "crypto", 0.42, 15, 0.6, 0.85, ["Cardano"], { coingeckoId: "cardano", binance: "ADAUSDT", decimals: 4 }],
  ["AVAX", "Avalanche", "crypto-l1", "crypto", 13, 5.5, 0.4, 0.9, ["Avalanche"], { coingeckoId: "avalanche-2", binance: "AVAXUSDT" }],
  ["DOT", "Polkadot", "crypto-l1", "crypto", 2.2, 3.5, 0.25, 0.9, ["Polkadot"], { coingeckoId: "polkadot", binance: "DOTUSDT", decimals: 3 }],
  // ── DeFi ──
  ["LINK", "Chainlink", "defi", "crypto", 13, 9, 0.6, 0.85, ["Chainlink"], { coingeckoId: "chainlink", binance: "LINKUSDT" }],
  ["UNI", "Uniswap", "defi", "crypto", 5.5, 3.4, 0.3, 0.95, ["Uniswap"], { coingeckoId: "uniswap", binance: "UNIUSDT", decimals: 3 }],
  ["AAVE", "Aave", "defi", "crypto", 180, 2.7, 0.35, 0.95, ["Aave"], { coingeckoId: "aave", binance: "AAVEUSDT" }],
  ["LDO", "Lido DAO", "defi", "crypto", 0.65, 0.6, 0.08, 1.0, ["Lido"], { coingeckoId: "lido-dao", binance: "LDOUSDT", decimals: 4 }],
  ["CRV", "Curve DAO", "defi", "crypto", 0.4, 0.55, 0.1, 1.0, ["Curve Finance"], { coingeckoId: "curve-dao-token", binance: "CRVUSDT", decimals: 4 }],
  // ── Índices / Macro (marketCap = peso nominal en el mapa) ──
  ["SPX", "S&P 500", "macro", "index", 6800, 900, 0, 0.16, ["S&P 500", "S&P500", "SP500"], { yahoo: "^GSPC", decimals: 2 }],
  ["NDX", "Nasdaq 100", "macro", "index", 25000, 700, 0, 0.2, ["Nasdaq 100", "Nasdaq"], { yahoo: "^NDX", decimals: 2 }],
  ["DJI", "Dow Jones", "macro", "index", 47500, 450, 0, 0.15, ["Dow Jones", "the Dow"], { yahoo: "^DJI", decimals: 2 }],
  ["VIX", "VIX", "macro", "index", 16, 250, 0, 0.9, ["VIX", "volatility index", "índice del miedo"], { yahoo: "^VIX", decimals: 2 }],
  ["GOLD", "Oro", "macro", "commodity", 4200, 400, 0, 0.18, ["gold", "oro", "bullion"], { yahoo: "GC=F", decimals: 1 }],
  ["OIL", "Petróleo WTI", "macro", "commodity", 59, 300, 0, 0.36, ["crude oil", "WTI", "Brent", "petróleo", "OPEC"], { yahoo: "CL=F", decimals: 2 }],
  ["EURUSD", "EUR/USD", "macro", "forex", 1.165, 300, 0, 0.07, ["EUR/USD", "euro"], { yahoo: "EURUSD=X", decimals: 4 }],
  ["DXY", "Dólar (DXY)", "macro", "forex", 99, 220, 0, 0.07, ["dollar index", "DXY", "US dollar"], { yahoo: "DX-Y.NYB", decimals: 2 }],
  ["US10Y", "Bono EEUU 10A", "macro", "rate", 4.15, 250, 0, 0.25, ["10-year", "Treasury yield", "Treasuries", "bond yields"], { yahoo: "^TNX", decimals: 3 }],
];

export const ASSETS: AssetDef[] = rows.map(
  ([symbol, name, sector, assetClass, refPrice, mcapB, avgVolB, vol, aliases, extra]) => ({
    symbol,
    name,
    sector,
    assetClass,
    refPrice,
    marketCap: mcapB * B,
    avgVolume: avgVolB * B,
    vol,
    aliases,
    yahoo: assetClass === "stock" ? symbol : undefined,
    finnhub: assetClass === "stock" ? symbol : undefined,
    ...extra,
  }),
);

export const ASSET_MAP: Record<string, AssetDef> = Object.fromEntries(ASSETS.map((a) => [a.symbol, a]));

export const SECTORS: Record<SectorId, { label: string; short: string; filter: MarketFilter }> = {
  tech: { label: "Tecnología", short: "TECH", filter: "stocks" },
  semis: { label: "Semiconductores", short: "SEMIS", filter: "stocks" },
  finance: { label: "Finanzas", short: "FIN", filter: "stocks" },
  energy: { label: "Energía", short: "ENERGY", filter: "stocks" },
  health: { label: "Salud", short: "HEALTH", filter: "stocks" },
  "crypto-l1": { label: "Cripto Layer 1", short: "L1", filter: "crypto" },
  defi: { label: "DeFi", short: "DEFI", filter: "crypto" },
  macro: { label: "Índices / Macro", short: "MACRO", filter: "macro" },
};

export const SECTOR_ORDER: SectorId[] = ["tech", "semis", "finance", "energy", "health", "crypto-l1", "defi", "macro"];

export const TICKER_TAPE = ["SPX", "NDX", "BTC", "ETH", "GOLD", "EURUSD", "VIX", "US10Y"];

export function matchesFilter(def: Pick<AssetDef, "sector">, filter: MarketFilter) {
  return filter === "all" || SECTORS[def.sector].filter === filter;
}

export function isCrypto(symbol: string) {
  return ASSET_MAP[symbol]?.assetClass === "crypto";
}
