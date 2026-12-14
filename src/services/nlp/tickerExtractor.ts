// Extractor de tickers: cashtags ($NVDA), símbolos en mayúsculas y diccionario
// de alias (nombres de empresa / producto / activo) con límites de palabra.
import { ASSETS } from "@/lib/assets";

// Símbolos que son palabras comunes: solo cuentan como cashtag ($V, $MA...).
const AMBIGUOUS = new Set(["V", "MA", "GS", "MU", "UNI", "DOT", "LINK", "SOL", "OIL", "GOLD", "ADA", "CRV", "LDO", "META", "DJI", "AAVE", "ETH", "BTC", "XRP", "BNB", "AVAX"]);
// Alias de cripto que sí aceptamos en mayúsculas sin "$" porque son inequívocos.
const SAFE_UPPER = new Set(["BTC", "ETH", "XRP", "BNB", "AVAX", "AAVE", "NVDA", "AAPL", "TSLA", "AMD", "MSFT", "GOOGL", "AMZN"]);

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

interface Matcher {
  symbol: string;
  re: RegExp;
}

const matchers: Matcher[] = [];
for (const a of ASSETS) {
  for (const alias of a.aliases) {
    // Alias en minúsculas → case-insensitive; alias con mayúsculas tipo "WTI" → sensibles.
    const isAcronym = alias === alias.toUpperCase() && alias.length <= 5;
    matchers.push({
      symbol: a.symbol,
      re: new RegExp(`(?<![\\w$])${escape(alias)}(?![\\w])`, isAcronym ? "" : "i"),
    });
  }
}

const SYMBOLS = new Map(ASSETS.map((a) => [a.symbol.replace(".", ""), a.symbol]));
SYMBOLS.set("BRKB", "BRK.B");

export function extractTickers(text: string): string[] {
  const found = new Set<string>();
  if (!text) return [];
  // 1) Cashtags: $NVDA, $BTC, $BRK.B
  for (const m of text.matchAll(/\$([A-Za-z]{1,6}(?:\.[A-Za-z])?)\b/g)) {
    const s = SYMBOLS.get(m[1].toUpperCase().replace(".", ""));
    if (s) found.add(s);
  }
  // 2) Símbolos en mayúsculas sueltos (no ambiguos)
  for (const m of text.matchAll(/(?<![\w$])([A-Z]{2,6})(?![\w])/g)) {
    const sym = SYMBOLS.get(m[1]);
    if (sym && (!AMBIGUOUS.has(sym) || SAFE_UPPER.has(sym))) found.add(sym);
  }
  // 3) Alias / nombres
  for (const { symbol, re } of matchers) if (re.test(text)) found.add(symbol);
  return Array.from(found).slice(0, 6);
}
