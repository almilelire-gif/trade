# Inversum · Mercados en un vistazo

Web de inteligencia de mercado y seguimiento social para inversores y traders, **100 % viable con infraestructura y datos gratuitos**. El diseño es minimalista y habla en lenguaje claro: cada bloque responde a *quién* (logo y nombre), *qué* (precio y variación, o titular) y *por qué importa* (una sola etiqueta: «Subiendo fuerte», «Noticia clave», «Muy comentado»…). El detalle avanzado está en la ficha lateral o tras «Ver más detalles».

- **Resumen — «¿Qué está pasando ahora?»**: tres tarjetas (lo que más sube y por qué, la noticia clave y el último movimiento de quien sigues), el mapa de mercado junto a «Última hora», y los trades de la comunidad.
- **Mapa de mercado**: treemap proporcional (`d3-hierarchy`) con logo, ticker y variación en cada casilla. Selectores *Categoría* (Todo, Acciones, Cripto, Tecnología, Finanzas…) y *Ver por* (cambio hoy, semana o mes, popularidad, actividad). Un clic en un sector lo amplía.
- **Noticias en vivo**: RSS de varias fuentes, Reddit, puentes sociales de X (Nitter/RSSHub) y mensajes de la comunidad. Todo pasa por un pipeline NLP (tickers, sentimiento, impacto y deduplicación). Cada noticia lleva el icono real de su fuente y una sola insignia: Clave, Positivo, Negativo o Neutral. Pestañas *Todo · Importante · Mis favoritos*, pausa y contador «X nuevas actualizaciones».
- **Inversores**: ranking, tarjetas sociales de cada trade (avatar, rentabilidad global, COMPRA/VENTA, precio de entrada, plazo, idea, «Me gusta», comentarios y «Simular en mi cartera»), y perfiles con curva de rendimiento, reparto, historial inmutable y comentarios.
- **Favoritos**: tus activos, alertas («avísame si sube +3 %» o «si hay noticia clave») con aviso en la app y sonido opcional, y una cartera simulada.
- **Ficha lateral de activo**: se abre al hacer clic en el mapa, en una pastilla de activo o en la búsqueda (`Ctrl + K`), sin recargar la página.
- **Logos en todas partes**: acciones (Parqet → favicon de Google), criptos (CoinGecko → CoinCap → repositorio público de iconos) e índices (glifos). Si una imagen falla se muestra un avatar con iniciales y un degradado único: nunca un icono roto. Avatares de inversores con DiceBear.

> Cada dato indica de forma honesta **de dónde viene**: «En vivo», «Con retraso», «Último dato», «Simulado» o «Ejemplo». La app nunca hace pasar datos simulados por reales.

## Stack

| Capa | Tecnología |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 + TypeScript estricto |
| UI | Tailwind CSS, Lucide, componentes propios estilo shadcn, Inter + JetBrains Mono (números tabulares) |
| Datos en cliente | TanStack Query (polling inteligente) + **Web Worker** con WebSocket de Binance (lotes de 1 s, backoff y watchdog de silencio) |
| Visualización | `d3-hierarchy` (treemap) + SVG propio (sparklines, gráfico de precio, curva de rendimiento, donut) |
| BD | Prisma + PostgreSQL (Neon/Supabase, capa gratuita), con **fallback en memoria** si no hay BD |
| Despliegue | Vercel (Hobby) + Cron diario a `/api/ingest` |

## Fuentes de datos (todas gratuitas)

| Dato | Fuente | Clave |
|---|---|---|
| Cripto (REST) | CoinGecko `/coins/markets` (precio, 24h/7d/30d, volumen, sparkline) | No |
| Cripto (tiempo real) | Binance WebSocket público (`data-stream.binance.vision`) desde un Web Worker | No |
| Cripto (respaldo) | Binance REST público (`data-api.binance.vision`) | No |
| Acciones, índices, oro, petróleo, divisas | Yahoo Finance (endpoint de gráficos público, con circuit breaker) | No |
| Acciones en tiempo real | Finnhub (60 req/min) | `FINNHUB_API_KEY` (opcional) |
| Ficha puntual de acciones | Alpha Vantage (25 req/día, caché de 6 h) | `ALPHA_VANTAGE_API_KEY` (opcional) |
| Noticias | RSS: MarketWatch, CNBC, Yahoo Finance, Investing.com, CoinDesk, Cointelegraph, Federal Reserve, SEC (notas de prensa + EDGAR 8-K) | No |
| Social | Reddit JSON público (r/wallstreetbets, r/stocks, r/investing, r/CryptoCurrency) con fallback a RSS + `SOCIAL_RSS_URLS` (Nitter/RSSHub) | No |
| Sin conexión | **Simulador realista determinista** + generador de titulares DEMO (etiquetados) | — |

**Arquitectura defensiva:**
- Cada proveedor tiene su propia caché (stale-while-revalidate y deduplicación de peticiones en curso).
- Cada proveedor tiene su propio *circuit breaker*: tras 3 fallos se pausa 5 min.
- El primer refresco de cada fuente tiene un límite de tiempo de 3,5 s.
- La CDN de Vercel cachea las respuestas (`s-maxage`) para proteger los límites de las APIs.

El simulador es **determinista en el tiempo** (proceso AR(1) diario más un puente browniano intradía). Así, todas las instancias serverless muestran el mismo precio en el mismo instante. Cuando una fuente real responde, sus valores sustituyen a los simulados y las curvas se reescalan para terminar en el precio real.

---

## Arranque local

```bash
npm install          # ejecuta también `prisma generate`
cp .env.example .env.local   # opcional: todas las variables son opcionales
npm run dev          # http://localhost:3000
```

Sin ninguna variable de entorno la app funciona en **modo resiliente**: almacén en memoria sembrado con 10 traders y unas 250 operaciones, precios reales donde haya red y simulados donde no.

### Con PostgreSQL (opcional)

```bash
# 1. Crea una BD gratuita en https://neon.tech o https://supabase.com y copia su URL
# 2. En .env.local:  DATABASE_URL="postgresql://...?...sslmode=require"
npx prisma db push   # crea las tablas
npm run db:seed      # opcional: la app se auto-siembra si detecta la BD vacía
```

> **Supabase:** para `prisma db push` usa la cadena *Session pooler* (puerto 5432). En Vercel puedes usar la de *Transaction pooler* (puerto 6543) añadiendo `?pgbouncer=true`.

Si `DATABASE_URL` existe pero la BD no responde, o faltan las tablas, la app **no falla con un 500**. Pasa a memoria y lo indica en `/api/health` (`degradedReason`).

---

## Despliegue automático: GitHub → Vercel

1. **Sube el repo a GitHub** (ya lo está si lees esto en GitHub). Vercel despliega a producción la rama `main`. Si trabajas en otra rama, fusiónala en `main` o cambia la *Production Branch* en Vercel (Settings → Git).
2. Entra en **https://vercel.com/new** → *Import Git Repository* → elige este repo. Vercel detecta Next.js automáticamente (`vercel.json` ya fija `npm install` y `npm run build`).
3. Pulsa **Deploy**. El primer despliegue funciona **sin variables de entorno**: modo memoria + fuentes públicas.
4. (Recomendado) En **Settings → Environment Variables** añade:
   - `CRON_SECRET`: un valor aleatorio (`openssl rand -hex 32`). Vercel Cron lo envía solo como `Authorization: Bearer …`.
   - `DATABASE_URL`: tu Postgres de Neon/Supabase. Ejecuta una vez `npx prisma db push` desde tu máquina contra esa URL.
   - `FINNHUB_API_KEY`: opcional, para acciones en tiempo real.
5. **Redeploy** (Deployments → ⋯ → Redeploy) para aplicar las variables.
6. A partir de aquí, **cada `git push` a `main` despliega solo**, y cada push a otra rama crea un *Preview Deployment*.

**Cron:** `vercel.json` programa `/api/ingest` una vez al día (`0 6 * * *`), que es el límite del plan Hobby. El endpoint refresca todas las fuentes y, si hay BD, guarda las noticias y un snapshot de mercado. El feed en vivo no depende del cron: se refresca bajo demanda con caché.

---

## Variables de entorno

Ver [`.env.example`](./.env.example). Todas son opcionales:

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | PostgreSQL. Sin ella se usa memoria (los datos sociales nuevos se pierden al reciclar la instancia). |
| `CRON_SECRET` | Protege `/api/ingest`. |
| `FINNHUB_API_KEY` | Cotizaciones en tiempo real de acciones de EE. UU. |
| `ALPHA_VANTAGE_API_KEY` | Respaldo puntual en la ficha de un activo. |
| `DISABLE_YAHOO` | `true` desactiva los endpoints públicos de Yahoo. |
| `SOCIAL_RSS_URLS` | Feeds RSS de X vía Nitter/RSSHub o listas curadas (separados por comas). |
| `EXTRA_NEWS_RSS_URLS` | Feeds RSS de noticias adicionales. |
| `REDDIT_SUBREDDITS` | Subreddits a escuchar. |
| `SEC_USER_AGENT` | User-Agent con contacto que la SEC exige (ej. `MiApp contacto@midominio.com`). |
| `DEMO_MODE` | `true` desactiva todas las llamadas externas (desarrollo offline). |

---

## Estructura

```text
src/
  app/
    api/
      market/            # snapshot de mercado + /[symbol] (ficha + holders)
      feed/              # GET feed normalizado · POST mensaje de comunidad
      trades/            # GET/POST trades · /[id]/close · /[id]/comments · /leaderboard · /traders/[username]
      ingest/            # Cron/worker: refresca fuentes y persiste en BD
      health/            # estado de BD y proveedores
    (dashboard)/         # Centro de Mando, /heatmap, /feed, /social, /trader/[username], /watchlist
  components/
    layout/              # TopBar, Sidebar, TickerTape, LiveStatus, CommandPalette (⌘K)
    heatmap/             # TreemapCanvas, HeatmapControls, AssetTooltip, SectorStats
    feed/                # LiveFeedStream, FeedCard, FeedFilters, TopMovers, CommunityComposer, RadarSidebar
    social/              # TraderLeaderboard, TradeFeedCard, NewTradeModal, EquityCurve, PortfolioChart, TradeHistory…
    asset-drawer/        # Panel lateral de detalle de activo
    watchlist/           # WatchlistPanel, AlertsManager, AlertsEngine, PaperPortfolio
    ui/                  # Badges, Sparkline, Skeleton, Price (flash), Modal, Segmented…
  services/
    providers/           # coinGecko, binance, yahoo, finnhub, alphaVantage, rssNews, redditSocial, mockLive, demoNews
    nlp/                 # tickerExtractor, sentimentAnalyzer, deduplicator, pipeline
    cache/               # memoryCache (SWR + dedupe) y circuitBreaker
    market/ feed/ social/ store/   # orquestadores, métricas y almacenes (memoria / Prisma)
  workers/binance.worker.ts        # WebSocket fuera del hilo principal
  lib/                             # tipos, universo de activos, formateadores, colores, db
prisma/schema.prisma · prisma/seed.ts
```

## Transparencia en la zona social

- **Paper trading verificado:** el precio de entrada y salida lo fija **el servidor** con el último precio de mercado. El usuario no puede inventarlo.
- **Historial inmutable:** no existe ningún endpoint para borrar operaciones, solo para cerrarlas.
- Cada perfil muestra si su cartera es `CARTERA SIMULADA` o `AUTO-REPORTADA`, junto a un aviso legal visible.
- Métricas automáticas: rentabilidad acumulada (compuesta por % asignado), 7D/30D, win rate, drawdown máximo, activos favoritos y distribución actual.

## Limitaciones conocidas del MVP

- **Autenticación:** la identidad es un *handle* guardado en el navegador (sin contraseña). Watchlist, alertas, seguidos y cartera virtual viven en `localStorage`. El siguiente paso natural es Auth.js o Supabase Auth, y los modelos `Follow`, `Alert` y `PortfolioPosition` ya están en el esquema.
- **Yahoo y Reddit** no son APIs oficiales y pueden limitar las peticiones desde IPs de centros de datos. El circuit breaker y las etiquetas de procedencia lo gestionan sin romper la UI.
- **Precios de referencia del simulador:** son aproximados y solo se usan cuando no hay datos reales (siempre marcados como `SIMULADO`).

## Inspiración

Patrones adaptados (no copiados) de: OpenTerminalUI (procedencia del dato, ⌘K, drill-down), Market-Terminal de alexmekhail (REST inicial y luego stream), market-terminal de andregilferreira (caché defensiva para APIs gratuitas, SEC EDGAR), market-terminal de arthurfrollini (Web Worker, backoff y watchdog) y breaking_news_market_sentiment (clasificación por tipo y sentimiento).

---

*Contenido informativo, no constituye asesoramiento financiero.*
