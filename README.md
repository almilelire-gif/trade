# Inversum · Mercados en un vistazo

Red social financiera y terminal de mercado para inversores y traders, **100 % viable con infraestructura y datos gratuitos**. El diseño es minimalista y habla en lenguaje claro: cada bloque responde a *quién* (logo y nombre), *qué* (precio y variación, o titular) y *por qué importa* (una sola etiqueta: «Subiendo fuerte», «Noticia clave», «Muy comentado»…). El detalle avanzado está en la ficha lateral o tras «Ver más detalles».

- **Red social (Inicio)**: feed *Para ti / Siguiendo* al estilo X/LinkedIn. Publicaciones de hasta 500 caracteres con `$TICKER` enlazados y adjuntos enriquecidos (tarjeta de noticia, de trade o de gráfico). Me gusta, comentarios en hilo, repost y cita, guardar, compartir por mensaje y seguir.
- **Cuentas**: registro, inicio de sesión (email o @usuario) y **modo demo** en un clic. Contraseñas con scrypt y sesión en cookie httpOnly firmada. Perfil con avatar, nombre, @usuario, bio y estilo inversor; seguidores/seguidos y pestañas *Publicaciones · Trades · Guardados · Gráficos y favoritos*.
- **Mensajes directos**: lista de conversaciones con búsqueda, chat con lectura/no leídos (insignia en la barra), y envío de noticias, trades, gráficos, publicaciones o tickers como tarjetas. Las cuentas nuevas reciben chats de bienvenida.
- **Ajustes**: idioma ES/EN (traducciones reales, elegible al registrarse o después), cuenta y perfil, privacidad (perfil privado, quién puede escribirte), moneda $/€, sensibilidad del feed de noticias, alertas, y comportamiento en vivo (tiempo real / normal / manual).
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

### Con PostgreSQL (recomendado para la red social)

```bash
# 1. Crea un proyecto gratuito en https://supabase.com (o https://neon.tech)
# 2. En .env.local:
#      DATABASE_URL="postgresql://...:6543/postgres?pgbouncer=true"   # Transaction pooler
#      DIRECT_URL="postgresql://...:5432/postgres"                    # Session pooler / directa
#      AUTH_SECRET="$(openssl rand -hex 32)"
npm run db:push      # crea/actualiza las tablas (nunca acepta pérdida de datos)
npm run dev          # se auto-siembra si detecta la BD vacía (perfiles, publicaciones, chats)
```

### Probar la red social

1. Abre `http://localhost:3000` y pulsa **Probar en modo demo** (o *Crear cuenta*).
2. Publica algo con `$NVDA`, adjunta una noticia o un gráfico, y da Me gusta / comenta / repostea.
3. **Mensajes** (icono de la barra): la cuenta demo trae 2 chats sin leer con tarjetas de trade y gráfico.
4. **Ajustes**: cambia a *English* y a €; la interfaz y los precios se actualizan al momento.
5. Abre un perfil (clic en un avatar) → Seguir → pestaña *Siguiendo* del Inicio.

Sin `DATABASE_URL` todo funciona igual, pero en memoria (se pierde al reiniciar).

Si `DATABASE_URL` existe pero la BD no responde, o faltan las tablas, la app **no falla con un 500**. Pasa a memoria y lo indica en `/api/health` (`degradedReason`).

---

## Despliegue automático: GitHub → Vercel

1. **Sube el repo a GitHub** (ya lo está si lees esto en GitHub). Vercel despliega a producción la rama `main`. Si trabajas en otra rama, fusiónala en `main` o cambia la *Production Branch* en Vercel (Settings → Git).
2. Entra en **https://vercel.com/new** → *Import Git Repository* → elige este repo. Vercel detecta Next.js automáticamente (`vercel.json` ya fija `npm install` y `npm run build`).
3. Pulsa **Deploy**. El primer despliegue funciona **sin variables de entorno**: modo memoria + fuentes públicas.
4. (Recomendado) En **Settings → Environment Variables** añade:
   - `DATABASE_URL`: Supabase *Transaction pooler* (puerto 6543) con `?pgbouncer=true`.
   - `DIRECT_URL`: Supabase *Session pooler* (puerto 5432). El build (`vercel-build`) la usa para crear o actualizar las tablas solo.
   - `AUTH_SECRET`: un valor aleatorio (`openssl rand -hex 32`) para firmar las sesiones.
   - `CRON_SECRET`: un valor aleatorio. Vercel Cron lo envía solo como `Authorization: Bearer …`.
   - `FINNHUB_API_KEY`: opcional, para acciones en tiempo real.
5. **Redeploy** (Deployments → ⋯ → Redeploy) para aplicar las variables.
6. A partir de aquí, **cada `git push` a `main` despliega solo**, y cada push a otra rama crea un *Preview Deployment*.

**Cron:** `vercel.json` programa `/api/ingest` una vez al día (`0 6 * * *`), que es el límite del plan Hobby. El endpoint refresca todas las fuentes y, si hay BD, guarda las noticias y un snapshot de mercado. El feed en vivo no depende del cron: se refresca bajo demanda con caché.

---

## Variables de entorno

Ver [`.env.example`](./.env.example). Todas son opcionales:

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | PostgreSQL. Sin ella se usa memoria (cuentas, publicaciones y mensajes se pierden al reciclar la instancia). |
| `DIRECT_URL` | Conexión directa para sincronizar el esquema (`npm run db:push` y el build de Vercel). |
| `AUTH_SECRET` | Firma las cookies de sesión. Imprescindible en producción. |
| `SKIP_DB_PUSH` | `1` desactiva la sincronización automática del esquema en el build. |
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
      auth/ me/          # registro, login, demo, logout, sesión · PATCH perfil y ajustes
      posts/ users/      # publicaciones (like, guardar, repost, comentarios) · perfiles y seguir
      messages/          # conversaciones y mensajes directos
      health/            # estado de BD y proveedores
    (dashboard)/         # Inicio (red social), /heatmap, /feed, /social, /trader/[username], /post/[id], /messages, /settings, /watchlist
  components/
    layout/              # TopBar, Sidebar, TickerTape, LiveStatus, CommandPalette (⌘K)
    heatmap/             # TreemapCanvas, HeatmapControls, AssetTooltip, SectorStats
    feed/                # LiveFeedStream, FeedCard, FeedFilters, TopMovers, CommunityComposer, RadarSidebar
    network/             # PostCard, Composer, SocialFeed, Profile, Messages, SettingsView, AuthModal, ShareModal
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

- **Cuentas:** autenticación propia (scrypt + cookie firmada), sin recuperación de contraseña por email todavía. Watchlist, alertas y cartera virtual siguen en `localStorage`.
- **Traducción:** la interfaz principal está en ES/EN. Algunos textos de componentes antiguos (controles del mapa, partes de la ficha de activo) siguen solo en español, y las noticias se muestran en su idioma original.
- **Yahoo y Reddit** no son APIs oficiales y pueden limitar las peticiones desde IPs de centros de datos. El circuit breaker y las etiquetas de procedencia lo gestionan sin romper la UI.
- **Precios de referencia del simulador:** son aproximados y solo se usan cuando no hay datos reales (siempre marcados como `SIMULADO`).

## Inspiración

Patrones adaptados (no copiados) de: OpenTerminalUI (procedencia del dato, ⌘K, drill-down), Market-Terminal de alexmekhail (REST inicial y luego stream), market-terminal de andregilferreira (caché defensiva para APIs gratuitas, SEC EDGAR), market-terminal de arthurfrollini (Web Worker, backoff y watchdog) y breaking_news_market_sentiment (clasificación por tipo y sentimiento).

---

*Contenido informativo, no constituye asesoramiento financiero.*
