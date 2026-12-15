// Catálogo de fuentes. Cada fuente es un dato, no código: para añadir una basta
// con una línea aquí (se sincroniza con la tabla `sources` al arrancar).
//
// Niveles:
//   S · origen crítico (registros oficiales, comunicados, bancos centrales, suspensiones)
//   A · agencias y medios rápidos
//   B · redes y comunidades
//   C · agregadores para contraste
//
// Las URL marcadas con «verificar» no se han podido comprobar desde fuera del
// servidor: si fallan, el motor las desactiva solo y avisa por Telegram.

export interface SourceDef {
  id: string;
  label: string;
  url: string;
  sourceType: "news" | "filing" | "social";
  tier: "S" | "A" | "B" | "C";
  /** Intervalo mínimo y máximo entre consultas (segundos). */
  min: number;
  max: number;
}

const SEC_CURRENT = (type: string, count = 40) =>
  `https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=${encodeURIComponent(type)}&company=&dateb=&owner=include&count=${count}&output=atom`;

export const CATALOG: SourceDef[] = [
  // ───────────── Nivel S · origen ─────────────
  // SEC EDGAR (límite oficial: 10 peticiones/s y User-Agent con contacto).
  { id: "sec-8k", label: "SEC · 8-K (hechos relevantes)", url: SEC_CURRENT("8-K"), sourceType: "filing", tier: "S", min: 10, max: 60 },
  { id: "sec-6k", label: "SEC · 6-K (emisores extranjeros)", url: SEC_CURRENT("6-K"), sourceType: "filing", tier: "S", min: 20, max: 120 },
  { id: "sec-form4", label: "SEC · Form 4 (operaciones de directivos)", url: SEC_CURRENT("4", 100), sourceType: "filing", tier: "S", min: 20, max: 120 },
  { id: "sec-13d", label: "SEC · 13D (participaciones activistas)", url: SEC_CURRENT("SC 13D"), sourceType: "filing", tier: "S", min: 60, max: 300 },
  { id: "sec-s1", label: "SEC · S-1 (salidas a bolsa)", url: SEC_CURRENT("S-1"), sourceType: "filing", tier: "S", min: 120, max: 600 },
  { id: "sec-10q", label: "SEC · 10-Q (resultados trimestrales)", url: SEC_CURRENT("10-Q"), sourceType: "filing", tier: "S", min: 60, max: 300 },
  { id: "sec-10k", label: "SEC · 10-K (informe anual)", url: SEC_CURRENT("10-K"), sourceType: "filing", tier: "S", min: 120, max: 600 },
  { id: "sec-press", label: "SEC · comunicados", url: "https://www.sec.gov/news/pressreleases.rss", sourceType: "news", tier: "S", min: 120, max: 900 },

  // Suspensiones de cotización. Sus condiciones piden no consultar más de 1 vez por minuto.
  { id: "nasdaq-halts", label: "Nasdaq · suspensiones de cotización", url: "https://www.nasdaqtrader.com/rss.aspx?feed=tradehalts", sourceType: "filing", tier: "S", min: 60, max: 60 },

  // Distribuidoras de comunicados de empresas.
  { id: "globenewswire", label: "GlobeNewswire", url: "https://www.globenewswire.com/RssFeed/orgclass/1/feedTitle/GlobeNewswire%20-%20News%20about%20Public%20Companies", sourceType: "news", tier: "S", min: 15, max: 120 },
  { id: "prn-all", label: "PR Newswire", url: "https://www.prnewswire.com/rss/news-releases-list.rss", sourceType: "news", tier: "S", min: 15, max: 120 },
  { id: "prn-financial", label: "PR Newswire · finanzas", url: "https://www.prnewswire.com/rss/financial-services-latest-news/financial-services-latest-news-list.rss", sourceType: "news", tier: "S", min: 30, max: 180 },
  { id: "businesswire", label: "Business Wire", url: "https://feed.businesswire.com/rss/home/?rss=G1QFDERJXkJeGVtRWA==", sourceType: "news", tier: "S", min: 15, max: 120 }, // verificar

  // Bancos centrales y organismos.
  { id: "fed-press", label: "Reserva Federal", url: "https://www.federalreserve.gov/feeds/press_all.xml", sourceType: "news", tier: "S", min: 60, max: 600 },
  { id: "fed-speeches", label: "Reserva Federal · discursos", url: "https://www.federalreserve.gov/feeds/speeches.xml", sourceType: "news", tier: "S", min: 120, max: 900 },
  { id: "ecb-press", label: "BCE", url: "https://www.ecb.europa.eu/rss/press.html", sourceType: "news", tier: "S", min: 60, max: 600 },
  { id: "boe-news", label: "Banco de Inglaterra", url: "https://www.bankofengland.co.uk/rss/news", sourceType: "news", tier: "S", min: 120, max: 900 },
  { id: "bls-latest", label: "BLS · datos de empleo e IPC", url: "https://www.bls.gov/feed/bls_latest.rss", sourceType: "news", tier: "S", min: 60, max: 600 },
  { id: "bea-news", label: "BEA · PIB e ingresos", url: "https://apps.bea.gov/rss/rss.xml", sourceType: "news", tier: "S", min: 120, max: 900 }, // verificar
  { id: "fda-press", label: "FDA · comunicados", url: "https://www.fda.gov/about-fda/contact-fda/stay-informed/rss-feeds/press-releases/rss.xml", sourceType: "news", tier: "S", min: 120, max: 900 },

  // ───────────── Nivel A · medios ─────────────
  { id: "cnbc-top", label: "CNBC", url: "https://www.cnbc.com/id/100003114/device/rss/rss.html", sourceType: "news", tier: "A", min: 45, max: 300 },
  { id: "cnbc-markets", label: "CNBC · mercados", url: "https://www.cnbc.com/id/10000664/device/rss/rss.html", sourceType: "news", tier: "A", min: 45, max: 300 },
  { id: "cnbc-earnings", label: "CNBC · resultados", url: "https://www.cnbc.com/id/15839135/device/rss/rss.html", sourceType: "news", tier: "A", min: 60, max: 300 },
  { id: "cnbc-economy", label: "CNBC · economía", url: "https://www.cnbc.com/id/20910258/device/rss/rss.html", sourceType: "news", tier: "A", min: 60, max: 300 },
  { id: "mw-pulse", label: "MarketWatch", url: "https://feeds.content.dowjones.io/public/rss/mw_marketpulse", sourceType: "news", tier: "A", min: 45, max: 300 },
  { id: "mw-top", label: "MarketWatch · portada", url: "https://feeds.content.dowjones.io/public/rss/mw_topstories", sourceType: "news", tier: "A", min: 60, max: 300 },
  { id: "wsj-markets", label: "WSJ · mercados", url: "https://feeds.a.dj.com/rss/RSSMarketsMain.xml", sourceType: "news", tier: "A", min: 60, max: 300 },
  { id: "yahoo", label: "Yahoo Finance", url: "https://finance.yahoo.com/news/rssindex", sourceType: "news", tier: "A", min: 60, max: 300 },
  { id: "investing", label: "Investing.com", url: "https://www.investing.com/rss/news_25.rss", sourceType: "news", tier: "A", min: 60, max: 300 },
  { id: "seekingalpha-mc", label: "Seeking Alpha · Market Currents", url: "https://seekingalpha.com/market_currents.xml", sourceType: "news", tier: "A", min: 45, max: 300 },
  { id: "benzinga", label: "Benzinga", url: "https://www.benzinga.com/feed", sourceType: "news", tier: "A", min: 45, max: 300 }, // verificar
  { id: "nasdaq-markets", label: "Nasdaq · noticias", url: "https://www.nasdaq.com/feed/rssoutbound?category=Markets", sourceType: "news", tier: "A", min: 60, max: 300 }, // verificar
  { id: "foxbusiness", label: "Fox Business", url: "https://moxie.foxbusiness.com/google-publisher/markets.xml", sourceType: "news", tier: "A", min: 90, max: 600 }, // verificar
  { id: "ft-markets", label: "Financial Times · mercados", url: "https://www.ft.com/markets?format=rss", sourceType: "news", tier: "A", min: 90, max: 600 },
  // España
  { id: "expansion-mercados", label: "Expansión · mercados", url: "https://e00-expansion.uecdn.es/rss/mercados.xml", sourceType: "news", tier: "A", min: 90, max: 600 }, // verificar
  { id: "cincodias", label: "Cinco Días", url: "https://feeds.elpais.com/mrss-s/pages/ep/site/cincodias.elpais.com/portada", sourceType: "news", tier: "A", min: 90, max: 600 }, // verificar
  { id: "eleconomista-mercados", label: "elEconomista · mercados", url: "https://www.eleconomista.es/rss/rss-mercados.php", sourceType: "news", tier: "A", min: 90, max: 600 }, // verificar
  { id: "europapress-economia", label: "Europa Press · economía", url: "https://www.europapress.es/rss/rss.aspx?ch=00136", sourceType: "news", tier: "A", min: 90, max: 600 }, // verificar
  // Cripto
  { id: "coindesk", label: "CoinDesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/", sourceType: "news", tier: "A", min: 60, max: 300 },
  { id: "cointelegraph", label: "Cointelegraph", url: "https://cointelegraph.com/rss", sourceType: "news", tier: "A", min: 60, max: 300 },
  { id: "theblock", label: "The Block", url: "https://www.theblock.co/rss.xml", sourceType: "news", tier: "A", min: 90, max: 600 }, // verificar
  { id: "decrypt", label: "Decrypt", url: "https://decrypt.co/feed", sourceType: "news", tier: "A", min: 90, max: 600 },

  // ───────────── Nivel B · comunidades ─────────────
  // Reddit: RSS público, uso no comercial. Si Inversum se monetiza, revisar sus condiciones.
  { id: "reddit-stocks", label: "r/stocks", url: "https://www.reddit.com/r/stocks/new/.rss", sourceType: "social", tier: "B", min: 180, max: 900 },
  { id: "reddit-wsb", label: "r/wallstreetbets", url: "https://www.reddit.com/r/wallstreetbets/new/.rss", sourceType: "social", tier: "B", min: 180, max: 900 },
  { id: "reddit-crypto", label: "r/CryptoCurrency", url: "https://www.reddit.com/r/CryptoCurrency/new/.rss", sourceType: "social", tier: "B", min: 180, max: 900 },
  { id: "reddit-investing", label: "r/investing", url: "https://www.reddit.com/r/investing/new/.rss", sourceType: "social", tier: "B", min: 300, max: 1200 },

  // ───────────── Nivel C · contraste ─────────────
  { id: "gnews-markets", label: "Google News · mercados", url: "https://news.google.com/rss/search?q=stock+market+when:1h&hl=en-US&gl=US&ceid=US:en", sourceType: "news", tier: "C", min: 300, max: 1200 },
  { id: "gnews-bolsa", label: "Google News · bolsa", url: "https://news.google.com/rss/search?q=bolsa+OR+ibex+when:1h&hl=es&gl=ES&ceid=ES:es", sourceType: "news", tier: "C", min: 300, max: 1200 },
];
