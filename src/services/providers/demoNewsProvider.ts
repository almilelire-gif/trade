// Generador de titulares DEMO (etiquetados como tales). Solo se usa cuando las
// fuentes reales no devuelven suficientes ítems (p. ej. desarrollo offline o
// primer arranque). Es determinista por "cubo" de 45s: todas las instancias
// muestran los mismos ítems y aparece uno nuevo cada ~45s.
import { ASSETS } from "@/lib/assets";
import type { AssetDef } from "@/lib/types";
import { pick, seeded } from "@/lib/random";
import { simPriceAt } from "./mockLiveProvider";
import type { RawItem } from "../nlp/pipeline";

const BUCKET = 45_000;
const DAY = 86_400_000;

type Tpl = (a: AssetDef, pct: string, r: () => number) => string;

const STOCK_UP: Tpl[] = [
  (a, p, r) => `${a.name} ($${a.symbol}) sube ${p}% con un volumen ${(1.4 + r() * 1.6).toFixed(1)}x superior a su media`,
  (a) => `Analistas elevan el precio objetivo de ${a.name} tras unos resultados que superan las estimaciones`,
  (a, _p, r) => `${a.name} anuncia un programa de recompra de acciones de ${Math.round(5 + r() * 45)}.000 M$`,
  (a, p) => `${a.name} marca máximos de varias semanas (+${p}%): fuerte demanda y mejora de previsiones`,
];
const STOCK_DOWN: Tpl[] = [
  (a, p) => `${a.name} ($${a.symbol}) cae ${p}% tras rebajar sus previsiones para el trimestre`,
  (a) => `La SEC abre una investigación sobre prácticas contables de ${a.name}`,
  (a) => `Un gran banco rebaja la recomendación de ${a.name} a 'infraponderar' y recorta su precio objetivo`,
];
// Titulares "fuertes": solo se usan cuando el movimiento simulado es grande.
const STOCK_BIG_DOWN: Tpl[] = [(a, p) => `${a.name} se desploma ${p}% tras unos resultados por debajo de lo esperado`];
const STOCK_BIG_UP: Tpl[] = [(a, p) => `${a.name} se dispara ${p}% tras batir las estimaciones de resultados`];
const CRYPTO_UP: Tpl[] = [
  (a, _p, r) => `Los ETF de ${a.name} registran entradas de ${Math.round(1 + r() * 9)}00 M$ en la sesión`,
  (a, p, r) => `${a.name} ($${a.symbol}) rompe resistencia y sube ${p}% en 24h; liquidaciones de cortos de ${Math.round(2 + r() * 8)}0 M$`,
  (a) => `Actividad on-chain récord en la red de ${a.name}: direcciones activas en máximos`,
];
const CRYPTO_DOWN: Tpl[] = [
  (a, p, r) => `Liquidaciones de ${Math.round(2 + r() * 8)}0 M$ en futuros de ${a.name} tras una caída del ${p}%`,
  (a, p) => `${a.name} ($${a.symbol}) cae ${p}% por la presión vendedora de grandes tenedores`,
  (a) => `Salidas netas de los ETF de cripto presionan a ${a.name}`,
];
const MACRO_UP: Tpl[] = [
  () => `Fed: un miembro del FOMC ve 'apropiado' un recorte de tipos en la próxima reunión`,
  (a, p) => `${a.name} sube ${p}% mientras los operadores aumentan apuestas de recortes de tipos`,
  () => `El IPC de EEUU se modera más de lo esperado; el S&P 500 repunta`,
];
const MACRO_DOWN: Tpl[] = [
  () => `El IPC de EEUU sube más de lo esperado; los bonos caen y el dólar se fortalece`,
  (a, p) => `${a.name} cae ${p}%: el mercado reduce expectativas de recortes de la Fed`,
  () => `Aranceles: nuevas tensiones comerciales elevan la volatilidad (VIX) y hunden los índices`,
];
const SOCIAL: { sub: string; tpl: (a: AssetDef, up: boolean, p: string) => string }[] = [
  { sub: "wallstreetbets", tpl: (a, up) => (up ? `¿Alguien más cargando calls de $${a.symbol} antes de resultados? 🚀🚀` : `Mis puts de $${a.symbol} por fin imprimen 📉 ¿salgo ya o aguanto?`) },
  { sub: "stocks", tpl: (a, up, p) => (up ? `$${a.symbol} +${p}% hoy, ¿perseguir el movimiento o esperar retroceso?` : `¿Buen momento para entrar en $${a.symbol} tras la caída del ${p}%?`) },
  { sub: "investing", tpl: (a) => `Tesis a largo plazo sobre ${a.name} ($${a.symbol}): valoración, márgenes y riesgos` },
  { sub: "CryptoCurrency", tpl: (a, up) => (up ? `$${a.symbol} rompiendo resistencia, el volumen no miente 📈` : `$${a.symbol} perdiendo soporte clave, cuidado con el apalancamiento` ) },
];

export function generateDemoNews(now = Date.now(), buckets = 200): RawItem[] {
  const out: RawItem[] = [];
  const last = Math.floor(now / BUCKET);
  for (let b = last; b > last - buckets; b--) {
    const r = seeded(`news:${b}`);
    if (r() < 0.3) continue; // ritmo irregular
    const t = b * BUCKET + Math.floor(r() * BUCKET * 0.9);
    if (t > now) continue;
    const a = pick(r, ASSETS);
    const chg = (simPriceAt(a, t) / simPriceAt(a, t - DAY) - 1) * 100;
    const up = chg >= 0;
    const pct = Math.abs(chg).toFixed(1);
    const isSocial = r() < 0.3;
    let title: string;
    let source: string;
    let sourceType: RawItem["sourceType"] = "news";
    if (isSocial) {
      const pool = a.assetClass === "crypto" ? SOCIAL.filter((s) => s.sub === "CryptoCurrency" || s.sub === "wallstreetbets") : SOCIAL.filter((s) => s.sub !== "CryptoCurrency");
      const s = pick(r, pool);
      title = s.tpl(a, up, pct);
      source = `Demo · r/${s.sub}`;
      sourceType = "social";
    } else {
      const pool =
        a.assetClass === "crypto"
          ? up
            ? CRYPTO_UP
            : CRYPTO_DOWN
          : a.sector === "macro"
            ? up
              ? MACRO_UP
              : MACRO_DOWN
            : Math.abs(chg) >= 3
              ? up
                ? [...STOCK_UP, ...STOCK_BIG_UP]
                : [...STOCK_DOWN, ...STOCK_BIG_DOWN]
              : up
                ? STOCK_UP
                : STOCK_DOWN;
      title = pick(r, pool)(a, pct, r);
      source = "Demo · Newswire";
    }
    out.push({
      id: `demo-${b}`,
      title,
      summary: "Titular de demostración generado automáticamente a partir del simulador de mercado. Configura fuentes reales o espera a que respondan.",
      url: `demo://news/${b}`,
      source,
      sourceType,
      publishedAt: new Date(t).toISOString(),
      quality: "demo",
    });
  }
  return out;
}
