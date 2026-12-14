// Clasificador ligero de sentimiento e impacto basado en léxico financiero
// (inglés + español). Rápido, determinista y sin dependencias ni APIs.
import type { FeedCategory, FeedTag, Impact, Sentiment } from "@/lib/types";
import { ASSET_MAP } from "@/lib/assets";

const BULL: [RegExp, number][] = [
  [/\b(surge[sd]?|soar(s|ed|ing)?|skyrocket\w*|rall(y|ies|ied)|jump(s|ed)?|spike[sd]?)\b/i, 0.8],
  [/\b(beat[s]?|tops? estimates|record high|all[- ]time high|breakout|upgrade[sd]?|outperform)\b/i, 0.9],
  [/\b(gain[s]?|rise[sn]?|rose|climb(s|ed)?|higher|bullish|buyback|raises? guidance|strong demand)\b/i, 0.5],
  [/\b(approval|approved|approves|inflows?|partnership|wins? contract|rate cut[s]?|dovish)\b/i, 0.6],
  [/\b(sube[n]?|subida|dispara|disparan|máximos?|récord|alcista|rebota|repunte|mejora|supera|recompra|aprobación|entradas)\b/i, 0.7],
  [/(🚀|📈|moon|to the moon|calls)/i, 0.4],
];

const BEAR: [RegExp, number][] = [
  [/\b(plunge[sd]?|crash(es|ed)?|tumble[sd]?|sink[s]?|sank|plummet\w*|collapse[sd]?|selloff|sell-off)\b/i, 0.9],
  [/\b(miss(es|ed)?|downgrade[sd]?|cuts? guidance|warning|warns|bankrupt\w*|default[s]?|halt(ed)?|probe|lawsuit|fraud)\b/i, 0.8],
  [/\b(fall[s]?|fell|drop(s|ped)?|decline[sd]?|lower|slide[s]?|slump\w*|bearish|outflows?|layoffs?|recession|hawkish|rate hike[s]?)\b/i, 0.5],
  [/\b(cae[n]?|caída|desploma|desplome|hunde|bajista|pierde[n]?|recorta|rebaja|investigación|demanda|liquidaciones|salidas|despidos)\b/i, 0.7],
  [/(📉|puts|rug pull|hack(ed)?|exploit)/i, 0.5],
];

const HIGH_IMPACT = /\b(earnings|results|guidance|SEC|FDA|FOMC|Fed|CPI|payrolls|jobs report|rate (cut|hike)|merger|acquisition|acquire[sd]?|takeover|bankrupt\w*|halt(ed)?|ETF approval|crash|plunge|soar|record|resultados|beneficios|adquisición|fusión|tipos de interés|BCE|ECB|tariff[s]?|aranceles|8-K)\b/i;
const MACRO = /\b(Fed|FOMC|Powell|ECB|BCE|Lagarde|CPI|PCE|inflation|inflación|GDP|PIB|payrolls|jobs|unemployment|desempleo|Treasury|Treasuries|yields?|bonos?|rate (cut|hike)s?|tipos|tariff[s]?|aranceles|recession|recesión|OPEC|OPEP|dollar|dólar)\b/i;
const EARNINGS = /\b(earnings|EPS|revenue|quarter(ly)?|Q[1-4]|guidance|resultados|beneficios|ingresos|trimestre)\b/i;
const REGULATORY = /\b(SEC|FDA|DOJ|FTC|antitrust|lawsuit|regulator\w*|regulación|investigación|demanda|sanción|8-K|10-Q|10-K|filing)\b/i;
const MNA = /\b(merger|acquisition|acquire[sd]?|takeover|buyout|deal to buy|fusión|adquisición|compra de)\b/i;
const CRYPTO = /\b(crypto|cripto\w*|bitcoin|ethereum|blockchain|stablecoin|DeFi|altcoin|token|on-chain|halving|staking)\b/i;

export interface SentimentResult {
  sentiment: Sentiment;
  score: number; // -1..1
  impact: Impact;
  tags: FeedTag[];
  category: FeedCategory;
}

export function analyzeSentiment(text: string, tickers: string[] = []): SentimentResult {
  let bull = 0;
  let bear = 0;
  for (const [re, w] of BULL) if (re.test(text)) bull += w;
  for (const [re, w] of BEAR) if (re.test(text)) bear += w;
  // Negaciones simples ("not approved", "no supera") invierten parcialmente.
  if (/\b(not|no|fails? to|sin)\b/i.test(text)) [bull, bear] = [bull * 0.6 + bear * 0.2, bear * 0.8 + bull * 0.4];
  const raw = bull - bear;
  const score = Math.max(-1, Math.min(1, raw / 1.6));
  const sentiment: Sentiment = score > 0.15 ? "bullish" : score < -0.15 ? "bearish" : "neutral";

  const tags: FeedTag[] = [];
  const hi = HIGH_IMPACT.test(text);
  const pctMatch = text.match(/([+\-−]?\d{1,2}(?:[.,]\d+)?)\s?%/);
  const bigMove = pctMatch ? Math.abs(parseFloat(pctMatch[1].replace(",", ".").replace("−", "-"))) >= 5 : false;
  const impact: Impact = hi && (Math.abs(score) > 0.3 || bigMove) ? "high" : hi || bigMove || Math.abs(score) > 0.5 ? "medium" : "low";
  if (impact === "high") tags.push("HIGH_IMPACT");
  if (sentiment === "bullish") tags.push("BULLISH");
  if (sentiment === "bearish") tags.push("BEARISH");
  if (MACRO.test(text)) tags.push("MACRO");
  if (EARNINGS.test(text)) tags.push("EARNINGS");
  if (REGULATORY.test(text)) tags.push("REGULATORY");
  if (MNA.test(text)) tags.push("M&A");
  const cryptoTicker = tickers.some((t) => ASSET_MAP[t]?.assetClass === "crypto");
  if (CRYPTO.test(text) || cryptoTicker) tags.push("CRYPTO");

  const stockTicker = tickers.some((t) => ASSET_MAP[t]?.assetClass === "stock");
  const category: FeedCategory = tags.includes("CRYPTO")
    ? "crypto"
    : stockTicker
      ? "stocks"
      : tags.includes("MACRO") || tickers.some((t) => ASSET_MAP[t]?.sector === "macro")
        ? "macro"
        : "general";
  return { sentiment, score: Number(score.toFixed(2)), impact, tags, category };
}
