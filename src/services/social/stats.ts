// Métricas de inversor calculadas automáticamente a partir de su historial
// (rentabilidad acumulada, win rate, drawdown máximo, distribución...).
import type { AssetQuote, EquityPoint, TradePost, TradeView, Trader, TraderStats } from "@/lib/types";

export function tradeReturn(side: TradePost["side"], entry: number, exit: number): number {
  if (!entry || !exit) return 0;
  return side === "BUY" ? (exit / entry - 1) * 100 : (1 - exit / entry) * 100;
}

export function toTradeView(t: TradePost, quotes: Record<string, AssetQuote>, trader?: Trader): TradeView {
  const currentPrice = quotes[t.symbol]?.price ?? t.entryPrice;
  const ref = t.status === "CLOSED" && t.exitPrice ? t.exitPrice : currentPrice;
  return {
    ...t,
    currentPrice,
    pnlPct: tradeReturn(t.side, t.entryPrice, ref),
    trader: trader
      ? { displayName: trader.displayName, avatarColor: trader.avatarColor, portfolioType: trader.portfolioType, style: trader.style }
      : undefined,
  };
}

/**
 * Curva de rendimiento: cartera base 100; cada operación cerrada aporta
 * retorno × % asignado (compuesto). Las abiertas se valoran a mercado al final.
 */
export function computeStats(trades: TradePost[], quotes: Record<string, AssetQuote>, now = Date.now()): TraderStats {
  const closed = trades
    .filter((t) => t.status === "CLOSED" && t.exitPrice && t.closedAt)
    .sort((a, b) => a.closedAt!.localeCompare(b.closedAt!));
  const open = trades.filter((t) => t.status === "OPEN");

  let equity = 100;
  const firstTs = trades.length ? trades.reduce((m, t) => (t.openedAt < m ? t.openedAt : m), trades[0].openedAt) : new Date(now).toISOString();
  const curve: EquityPoint[] = [{ t: firstTs, v: 100 }];
  let wins = 0;
  for (const t of closed) {
    const r = tradeReturn(t.side, t.entryPrice, t.exitPrice!);
    if (r > 0) wins++;
    equity *= 1 + (r / 100) * (t.allocationPct / 100);
    curve.push({ t: t.closedAt!, v: equity });
  }
  let openContribution = 0;
  for (const t of open) {
    const px = quotes[t.symbol]?.price ?? t.entryPrice;
    openContribution += (tradeReturn(t.side, t.entryPrice, px) / 100) * (t.allocationPct / 100);
  }
  const finalEquity = equity * (1 + openContribution);
  curve.push({ t: new Date(now).toISOString(), v: finalEquity });

  let peak = -Infinity;
  let maxDd = 0;
  for (const p of curve) {
    peak = Math.max(peak, p.v);
    maxDd = Math.min(maxDd, (p.v / peak - 1) * 100);
  }

  const valueAt = (ts: number) => {
    let v = 100;
    for (const p of curve) {
      if (new Date(p.t).getTime() <= ts) v = p.v;
      else break;
    }
    return v;
  };
  const r7 = (finalEquity / valueAt(now - 7 * 86_400_000) - 1) * 100;
  const r30 = (finalEquity / valueAt(now - 30 * 86_400_000) - 1) * 100;

  const counts = new Map<string, number>();
  for (const t of trades) counts.set(t.symbol, (counts.get(t.symbol) ?? 0) + 1);
  const favoriteAssets = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([s]) => s);

  const allocMap = new Map<string, { pct: number; side: TradePost["side"] }>();
  for (const t of open) {
    const cur = allocMap.get(t.symbol);
    allocMap.set(t.symbol, { pct: (cur?.pct ?? 0) + t.allocationPct, side: t.side });
  }
  const allocation = Array.from(allocMap.entries())
    .map(([symbol, v]) => ({ symbol, pct: v.pct, side: v.side }))
    .sort((a, b) => b.pct - a.pct);

  return {
    totalReturn: (finalEquity / 100 - 1) * 100,
    return7d: r7,
    return30d: r30,
    winRate: closed.length ? (wins / closed.length) * 100 : 0,
    maxDrawdown: maxDd,
    favoriteAssets,
    openPositions: open.length,
    closedTrades: closed.length,
    totalTrades: trades.length,
    equityCurve: downsample(curve, 80),
    allocation,
  };
}

function downsample(points: EquityPoint[], max: number): EquityPoint[] {
  if (points.length <= max) return points;
  const step = (points.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => points[Math.round(i * step)]);
}
