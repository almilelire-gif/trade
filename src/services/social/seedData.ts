// Datos iniciales ricos y deterministas: traders de ejemplo con historial de
// operaciones coherente con el simulador de precios. Lo usan tanto el almacén
// en memoria como `prisma/seed.ts`.
import { ASSET_MAP } from "@/lib/assets";
import type { Comment, TradeHorizon, TradePost, TradeSide, Trader, TraderStyle } from "@/lib/types";
import { pick, seeded } from "@/lib/random";
import { simPriceAt } from "../providers/mockLiveProvider";

const DAY = 86_400_000;

interface Persona {
  username: string;
  displayName: string;
  bio: string;
  style: TraderStyle;
  avatarColor: string;
  portfolioType: Trader["portfolioType"];
  universe: string[];
  skill: number; // 0..1 "ventaja": prob. de forzar la dirección correcta (win ≈ 0.5 + skill/2)
  shortBias: number; // 0..1
  trades: number;
  followers: number;
}

export const PERSONAS: Persona[] = [
  { username: "vega_quant", displayName: "Vega Quant", bio: "Momentum intradía en semis y Nasdaq. Stops estrictos, nada de overnight.", style: "DAY_TRADER", avatarColor: "#3B82F6", portfolioType: "SIMULATED", universe: ["NVDA", "AMD", "AVGO", "MU", "TSM", "NDX", "TSLA"], skill: 0.3, shortBias: 0.35, trades: 34, followers: 4210 },
  { username: "lucia_value", displayName: "Lucía Valor", bio: "Value investing. Compro negocios con foso a precio razonable y espero.", style: "VALUE", avatarColor: "#10B981", portfolioType: "SELF_REPORTED", universe: ["BRK.B", "JPM", "JNJ", "V", "MA", "XOM", "GOOGL", "MSFT"], skill: 0.24, shortBias: 0.05, trades: 16, followers: 8930 },
  { username: "satoshi_swing", displayName: "Satoshi Swing", bio: "Swing en majors cripto. Estructura de mercado + funding + on-chain.", style: "CRYPTO", avatarColor: "#F59E0B", portfolioType: "SIMULATED", universe: ["BTC", "ETH", "SOL", "BNB", "XRP", "AVAX"], skill: 0.2, shortBias: 0.3, trades: 30, followers: 6120 },
  { username: "macro_marta", displayName: "Marta Macro", bio: "Macro global: tipos, dólar, oro y petróleo. Pienso en regímenes, no en velas.", style: "SWING", avatarColor: "#A855F7", portfolioType: "SELF_REPORTED", universe: ["GOLD", "OIL", "EURUSD", "SPX", "DXY", "NDX"], skill: 0.18, shortBias: 0.4, trades: 22, followers: 3470 },
  { username: "biotech_beto", displayName: "Beto Biotech", bio: "Catalizadores FDA y farma. Alta volatilidad, posiciones pequeñas.", style: "SWING", avatarColor: "#EC4899", portfolioType: "SIMULATED", universe: ["LLY", "NVO", "MRNA", "PFE", "UNH", "JNJ"], skill: 0.1, shortBias: 0.25, trades: 24, followers: 1280 },
  { username: "dividend_dani", displayName: "Dani Dividendos", bio: "Rentas pasivas: energía, bancos y aristócratas del dividendo.", style: "VALUE", avatarColor: "#14B8A6", portfolioType: "SELF_REPORTED", universe: ["XOM", "CVX", "COP", "JPM", "BAC", "JNJ", "PFE"], skill: 0.15, shortBias: 0.0, trades: 14, followers: 2150 },
  { username: "nq_scalper", displayName: "NQ Scalper", bio: "Scalping del Nasdaq y megacaps. 3-5 operaciones al día.", style: "DAY_TRADER", avatarColor: "#EF4444", portfolioType: "SIMULATED", universe: ["NDX", "SPX", "AAPL", "MSFT", "META", "AMZN", "TSLA"], skill: 0.12, shortBias: 0.45, trades: 40, followers: 970 },
  { username: "defi_degen", displayName: "DeFi Degen", bio: "Rotaciones en DeFi y L1 de alta beta. No es consejo financiero 🙃", style: "CRYPTO", avatarColor: "#8B5CF6", portfolioType: "SIMULATED", universe: ["AAVE", "UNI", "LINK", "LDO", "CRV", "SOL", "ETH"], skill: 0.04, shortBias: 0.15, trades: 28, followers: 2890 },
  { username: "growth_gaby", displayName: "Gaby Growth", bio: "Crecimiento tecnológico: IA, cloud y software. Horizonte 3-12 meses.", style: "SWING", avatarColor: "#06B6D4", portfolioType: "SIMULATED", universe: ["NVDA", "MSFT", "META", "AMZN", "CRM", "ORCL", "NFLX", "ADBE"], skill: 0.22, shortBias: 0.1, trades: 20, followers: 5340 },
  { username: "contrarian_carlos", displayName: "Carlos Contrarian", bio: "Vendo euforia, compro pánico. Cortos tácticos en extensiones.", style: "SWING", avatarColor: "#F97316", portfolioType: "SELF_REPORTED", universe: ["TSLA", "INTC", "BTC", "NFLX", "UNH", "VIX", "AMD"], skill: 0.07, shortBias: 0.6, trades: 21, followers: 1640 },
];

const THESES: Record<TradeSide, string[]> = {
  BUY: [
    "Rotura de resistencia con volumen creciente. Stop bajo el mínimo de ayer, objetivo en la siguiente zona de oferta.",
    "Resultados por encima del consenso y guía al alza. El mercado aún no descuenta la expansión de márgenes.",
    "Pullback a la media de 50 sesiones en tendencia alcista. Riesgo/beneficio 1:3.",
    "Valoración atractiva frente a su histórico y flujo de caja sólido. Acumulo en debilidad.",
    "Divergencia alcista en RSI + capitulación de volumen. Entrada táctica.",
    "Catalizador próximo (evento sectorial) con posicionamiento corto elevado: posible squeeze.",
    "Narrativa de IA intacta, demanda superior a la oferta durante varios trimestres.",
  ],
  SELL: [
    "Extensión excesiva sobre medias y sentimiento eufórico. Corto táctico con stop ajustado.",
    "Pérdida de soporte clave con volumen. Objetivo en el hueco inferior.",
    "Guía débil y compresión de márgenes; el mercado es demasiado optimista.",
    "Divergencia bajista y agotamiento del comprador. Busco reversión a la media.",
    "Riesgo regulatorio infravalorado. Cobertura frente a mi cartera larga.",
  ],
};

const COMMENTS = [
  "¿Dónde tienes el stop?",
  "Buena entrada, yo también la vi en el gráfico de 4h 👀",
  "No sé, el volumen no acompaña tanto como parece.",
  "Copiada en mi cartera simulada, a ver qué tal.",
  "Gran tesis, aunque yo esperaría al cierre semanal.",
  "¿Qué tamaño de posición recomiendas para esto?",
  "Los resultados del sector la semana que viene pueden cambiarlo todo.",
  "Cerrada la mía con +6%, gracias por la idea 🙏",
];

export interface SeedBundle {
  traders: Trader[];
  trades: TradePost[];
  comments: Comment[];
}

/**
 * @param anchors factor real/simulado por símbolo para que los precios de entrada
 *                históricos sean coherentes con el precio actual mostrado.
 */
export function generateSeed(now = Date.now(), anchors: Record<string, number> = {}): SeedBundle {
  const traders: Trader[] = [];
  const trades: TradePost[] = [];
  const comments: Comment[] = [];

  const priceAt = (symbol: string, t: number) => simPriceAt(ASSET_MAP[symbol], t) * (anchors[symbol] ?? 1);

  for (const p of PERSONAS) {
    const r = seeded(`persona:${p.username}`);
    traders.push({
      username: p.username,
      displayName: p.displayName,
      bio: p.bio,
      style: p.style,
      avatarColor: p.avatarColor,
      portfolioType: p.portfolioType,
      followers: p.followers,
      joinedAt: new Date(now - (200 + Math.floor(r() * 400)) * DAY).toISOString(),
    });

    for (let i = 0; i < p.trades; i++) {
      const symbol = pick(r, p.universe);
      const def = ASSET_MAP[symbol];
      if (!def) continue;
      const horizon: TradeHorizon =
        p.style === "DAY_TRADER" ? "INTRADAY" : p.style === "VALUE" ? (r() < 0.8 ? "LONG_TERM" : "SWING") : r() < 0.8 ? "SWING" : "LONG_TERM";
      const holdDays =
        horizon === "INTRADAY" ? 0.05 + r() * 0.3 : horizon === "SWING" ? 2 + r() * 18 : 20 + r() * 90;
      // Las operaciones más recientes tienen más densidad (sesgo hacia ahora).
      const ageDays = Math.pow(r(), 1.4) * 140;
      const openedAt = Math.floor(now - ageDays * DAY);
      const closeAt = openedAt + holdDays * DAY;
      const isOpen = closeAt > now - 60_000 || (horizon === "LONG_TERM" && r() < 0.25);
      const entry = priceAt(symbol, openedAt);
      const exit = isOpen ? undefined : priceAt(symbol, closeAt);
      // Con probabilidad "skill" el trader acierta la dirección.
      let side: TradeSide = r() < p.shortBias ? "SELL" : "BUY";
      const ref = exit ?? priceAt(symbol, now);
      const wentUp = ref >= entry;
      if (r() < p.skill) side = wentUp ? "BUY" : "SELL";
      if (p.shortBias === 0) side = "BUY";
      const id = `t_${p.username}_${i}`;
      const nComments = r() < 0.45 ? 1 + Math.floor(r() * 3) : 0;
      for (let c = 0; c < nComments; c++) {
        const author = pick(r, PERSONAS.filter((x) => x.username !== p.username)).username;
        comments.push({
          id: `c_${id}_${c}`,
          tradeId: id,
          username: author,
          body: pick(r, COMMENTS),
          createdAt: new Date(Math.min(now, openedAt + (c + 1) * 3_600_000 * (1 + r() * 10))).toISOString(),
        });
      }
      trades.push({
        id,
        username: p.username,
        symbol,
        side,
        entryPrice: entry,
        allocationPct: Math.round((p.style === "VALUE" ? 8 + r() * 14 : p.style === "DAY_TRADER" ? 10 + r() * 20 : 4 + r() * 14) * 10) / 10,
        thesis: pick(r, THESES[side]),
        horizon,
        status: isOpen ? "OPEN" : "CLOSED",
        exitPrice: exit ?? null,
        openedAt: new Date(openedAt).toISOString(),
        closedAt: isOpen ? null : new Date(closeAt).toISOString(),
        commentCount: nComments,
        likeCount: 0,
      });
    }
  }
  trades.sort((a, b) => b.openedAt.localeCompare(a.openedAt));
  return { traders, trades, comments };
}
