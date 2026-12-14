// Fuentes públicas y gratuitas de logotipos. Cada activo tiene una lista ordenada
// de URLs; el componente <AssetLogo> prueba una tras otra y, si todas fallan,
// muestra un avatar con iniciales y un degradado único (nunca un icono roto).
import { ASSET_MAP } from "./assets";
import { hashString } from "./random";

/** Dominio corporativo de cada acción (para el favicon de Google como respaldo). */
const STOCK_DOMAINS: Record<string, string> = {
  AAPL: "apple.com",
  MSFT: "microsoft.com",
  GOOGL: "google.com",
  AMZN: "amazon.com",
  META: "meta.com",
  TSLA: "tesla.com",
  NFLX: "netflix.com",
  ORCL: "oracle.com",
  CRM: "salesforce.com",
  ADBE: "adobe.com",
  NVDA: "nvidia.com",
  AVGO: "broadcom.com",
  TSM: "tsmc.com",
  AMD: "amd.com",
  ASML: "asml.com",
  MU: "micron.com",
  QCOM: "qualcomm.com",
  INTC: "intel.com",
  "BRK.B": "berkshirehathaway.com",
  JPM: "jpmorganchase.com",
  V: "visa.com",
  MA: "mastercard.com",
  BAC: "bankofamerica.com",
  GS: "goldmansachs.com",
  XOM: "exxonmobil.com",
  CVX: "chevron.com",
  COP: "conocophillips.com",
  OXY: "oxy.com",
  LLY: "lilly.com",
  JNJ: "jnj.com",
  UNH: "unitedhealthgroup.com",
  NVO: "novonordisk.com",
  PFE: "pfizer.com",
  MRNA: "modernatx.com",
};

export function faviconUrl(domain: string, size = 64) {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=${size}`;
}

// Logos que llegan con los datos (p. ej. CoinGecko devuelve la imagen oficial de cada cripto).
const remoteLogos = new Map<string, string>();

export function registerRemoteLogo(symbol: string, url: string | undefined) {
  if (url && /^https:\/\//.test(url)) remoteLogos.set(symbol, url);
}

export function logoSources(symbol: string): string[] {
  const def = ASSET_MAP[symbol];
  if (!def) return [];
  const out: string[] = [];
  if (def.assetClass === "crypto") {
    const remote = remoteLogos.get(symbol);
    if (remote) out.push(remote);
    const s = symbol.toLowerCase();
    out.push(`https://assets.coincap.io/assets/icons/${s}@2x.png`);
    out.push(`https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@master/128/color/${s}.png`);
  } else if (def.assetClass === "stock") {
    out.push(`https://assets.parqet.com/logos/symbol/${encodeURIComponent(symbol.replace(".", "-"))}?format=png`);
    const domain = STOCK_DOMAINS[symbol];
    if (domain) out.push(faviconUrl(domain, 128));
  }
  return out;
}

/** Degradado estable y único derivado de un texto (ticker, usuario…). */
export function gradientFor(seed: string) {
  const h = hashString(seed) % 360;
  return `linear-gradient(135deg, hsl(${h} 65% 48%), hsl(${(h + 48) % 360} 70% 32%))`;
}

/** Dos iniciales legibles: "BRK.B" → "BR", "Eli Lilly" → "EL". */
export function initialsOf(text: string) {
  const words = text.replace(/[_@.\-/]/g, " ").split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0] ?? "?").slice(0, 2).toUpperCase();
}
