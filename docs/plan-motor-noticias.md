# Inversum · Plan del motor de noticias 24/7

> **Objetivo:** que Inversum detecte, contraste y entregue las noticias que mueven el mercado **antes que la mayoría de las apps para inversores particulares**, funcionando las 24 horas y con **coste fijo de 0 €**: sin dominio de pago y sin IA de traducción.
>
> Este documento es el plan técnico completo: arquitectura, fuentes, cómo se contrasta la información, base de datos, entrega en tiempo real, fases de construcción, métricas de calidad, riesgos y aspectos legales.

---

## 0. Resumen en una página

| Pieza | Decisión | Coste |
|---|---|---|
| **Servidor 24/7** | Máquina virtual ARM de **Oracle Cloud Always Free**. Corre la ingesta, la base de datos, los modelos de IA locales y el canal en tiempo real. | 0 € |
| **Base de datos de noticias** | **PostgreSQL 16** en esa máquina, con `pgvector` (similitud semántica) y `pg_trgm` (texto). Neon se queda solo para usuarios y operaciones, como ahora. | 0 € |
| **Web** | Sigue en **Vercel**. Lee las noticias del motor y, si el motor cae, vuelve al modo actual (lectura directa de RSS). | 0 € |
| **Fuentes** | 150–250 fuentes en 5 niveles. Prioridad a las **fuentes de origen** (SEC, comunicados oficiales, bancos centrales, suspensiones de cotización, datos macro) sobre los medios que las repiten. | 0 € |
| **Contraste** | Cada noticia se agrupa en una **historia**. La historia pasa por los estados *Rumor → Publicado → Contrastado → Oficial*, según cuántas fuentes **independientes** la confirman y si hay fuente primaria. | 0 € |
| **Idioma** | **Sin traducción automática:** cada noticia se muestra en su idioma original (titular y extracto tal cual). La interfaz sigue en español. | 0 € |
| **IA** | Solo **local** y solo para analizar, no para redactar: sentimiento financiero y similitud entre noticias (para agrupar y contrastar). Los resúmenes con IA quedan como opción desactivada (§4.5). | 0 € |
| **Dirección pública** | Los usuarios solo ven **`trade-zeta-azure.vercel.app`** (renombrable gratis a otro `*.vercel.app` libre, p. ej. `inversum.vercel.app`). El servidor de noticias **no se expone a los usuarios**: solo Vercel habla con él, por HTTPS y con una clave secreta. | 0 € |
| **HTTPS del servidor sin dominio** | **Caddy** con certificado de Let's Encrypt **para la IP** de la máquina (Let's Encrypt emite ya certificados de IP de corta duración y Caddy los renueva solo). Alternativa si fallara: subdominio gratuito de DuckDNS. | 0 € |
| **Entrega** | Web: consulta cada 5 s a Vercel con **caché compartida de 5 s** (el coste no crece con el número de usuarios). Alertas **instantáneas** por **bot de Telegram** y **notificaciones push** (PWA), que salen directamente del servidor. | 0 € |
| **Latencia objetivo** | Fuentes de origen: **< 60 s** desde que se publican (< 15 s en datos macro programados). Medios: **< 2 min**. | — |

**Lo único que no se puede conseguir gratis** es la velocidad de un terminal Bloomberg o de las agencias de pago, ni las exclusivas que nacen en X (Twitter). El plan compensa con fuentes de origen y con detección de lo programado, y deja preparada la conexión de fuentes de pago para cuando los usuarios lo justifiquen (§12).

---

## 1. Diagnóstico del sistema actual

El feed actual (`src/services/feed/feedService.ts`) funciona así:

- Lee unas 11 fuentes RSS más Reddit, **solo cuando un usuario abre la página**, con 15 s de caché.
- Sin visitas no se recoge nada y no se pueden enviar alertas.
- Las fuentes son sobre todo **medios**, que publican minutos después del hecho.
- Vercel Hobby solo permite tareas programadas **una vez al día**, así que no sirve para vigilar en continuo.
- La deduplicación compara titulares, pero **no agrupa** la misma noticia contada por varios medios ni **contrasta** nada.
- No se guarda cuándo se detectó cada noticia, así que no se puede medir la ventaja frente a otros.

**Lo que se reaprovecha:** el extractor de tickers, el analizador de sentimiento y el deduplicador (`src/services/nlp/*`), los *circuit breakers* y la caché, y el código actual de lectura de RSS, que pasa a ser el **modo de emergencia** si el motor cae.

---

## 2. Arquitectura

```
                    ┌──────────────────────── Oracle Cloud (Always Free, ARM) ────────────────────────┐
                    │                                                                                  │
 Fuentes externas   │  ┌────────────┐   ┌─────────────┐   ┌──────────────┐   ┌──────────────────────┐  │
 (RSS, Atom, JSON,──┼─▶│ Planificador│──▶│  Recolector │──▶│  Normalizador │──▶│ Pipeline de análisis │  │
  HTML, WebSocket)  │  │ por fuente  │   │ (HTTP/WS)   │   │ + huella      │   │ tickers · entidades  │  │
                    │  └────────────┘   └─────────────┘   └──────────────┘   │ idioma · sentimiento │  │
                    │        ▲                 │ guarda bruto                 │ sentimiento · tipo   │  │
                    │        │                 ▼                              └──────────┬───────────┘  │
                    │  ┌────────────┐   ┌─────────────────────────────────────────────────▼─────────┐   │
                    │  │ Calendario │   │                PostgreSQL 16 + pgvector                    │   │
                    │  │ (macro,    │   │ raw_items · articles · stories · entities · events · ...  │   │
                    │  │ resultados)│   └───────┬──────────────────────────────┬────────────────────┘   │
                    │  └────────────┘           │ NOTIFY                       │                        │
                    │                   ┌───────▼────────┐            ┌────────▼─────────┐              │
                    │                   │ Agrupador y    │            │ Notificador       │──▶ Telegram  │
                    │                   │ contraste      │            │ (reglas, usuarios)│──▶ Web Push  │
                    │                   │ (historias)    │            └──────────────────┘              │
                    │                   └───────┬────────┘                                              │
                    │                   ┌───────▼────────┐                                              │
                    │                   │ API privada    │◀── Caddy (HTTPS por IP) + clave secreta     │
                    │                   └────────────────┘                                              │
                    └──────────────────────────────────────────────────────────────────────────────────┘
                                                │
                              ┌─────────────────┴──────────────────┐
                              ▼                                    ▼
                    Web en Vercel (Next.js)              Navegador / PWA del usuario
                    /api/feed → motor (o RSS directo         (consulta cada 5 s a
                    si el motor no responde)
```

### 2.1 Por qué esta arquitectura

- **Un proceso siempre encendido** es imprescindible: ni Vercel ni ningún plan gratuito sin servidor permite vigilar fuentes cada pocos segundos.
  - Cloudflare Workers gratis: tareas programadas como mínimo cada minuto y 10 ms de CPU por ejecución.
  - Neon gratis: 100 horas de cómputo al mes. Un proceso escribiendo 24/7 gasta 720.
- **Oracle Always Free** es la única opción gratuita con potencia de sobra: CPU ARM, 12–24 GB de RAM según la cuenta y 200 GB de disco. Caben PostgreSQL, el motor y modelos de IA locales.
- **Todo en TypeScript**, el mismo lenguaje que la web, para reutilizar `src/services/nlp`.
  - Los modelos de IA locales corren en Node con **ONNX Runtime / transformers.js**, sin segundo lenguaje.
- **PostgreSQL como cola de trabajos** (con `pg-boss`) y como **bus de eventos** (`LISTEN/NOTIFY`): no hace falta Redis ni Kafka. Con 10.000–50.000 noticias al día va sobrado.
- **Sin dominio propio:** la cara pública es la de Vercel (`trade-zeta-azure.vercel.app`). El servidor de Oracle solo atiende a Vercel:
  - HTTPS con **Caddy** y certificado de Let's Encrypt emitido para la IP de la máquina (renovación automática). Si en algún momento no se pudiera, se usa un subdominio gratuito de DuckDNS.
  - Toda petición debe llevar la cabecera `Authorization: Bearer <ENGINE_TOKEN>`. La clave está solo en las variables de entorno de Vercel y del servidor, nunca en el código.
  - Solo se abren los puertos 80 y 443 (lista de seguridad de Oracle y cortafuegos de la máquina); la base de datos y el resto de servicios no son accesibles desde fuera.
- **Por qué la web no se conecta en directo al servidor:** las funciones de Vercel Hobby tienen un máximo de 5 min por ejecución y un cupo mensual de invocaciones (1 millón según su documentación, aunque algunas páginas dicen 100.000). Una conexión abierta por usuario agotaría el cupo con pocos usuarios. Con caché compartida, Vercel llama al motor como máximo una vez cada 5 s, haya 10 o 10.000 usuarios (~520.000 llamadas/mes en el peor caso, dentro del cupo de 1 millón; si el cupo real fuera 100.000, se sube la caché a 30 s).
- Cuando haya dominio propio, se puede añadir conexión en directo (SSE) desde el navegador al servidor, sin pasar por Vercel.
- Con dominio propio en el futuro, se puede pasar a Cloudflare Tunnel (sin puertos abiertos) cambiando solo la configuración de entrada.

### 2.2 Servicios (Docker Compose en la máquina virtual)

| Servicio | Función |
|---|---|
| `postgres` | PostgreSQL 16 con `pgvector` y `pg_trgm`. Datos en el volumen de 200 GB. |
| `ingestor` | Planificador y recolectores (HTTP con ETag/Last-Modified, WebSocket, WebSub). Guarda el contenido bruto. |
| `analyzer` | Normaliza, extrae tickers y entidades, detecta idioma, calcula sentimiento y vectores semánticos. |
| `clusterer` | Agrupa en historias, calcula el estado de contraste y la puntuación de impacto. |
| `notifier` | Evalúa reglas (globales y de cada usuario) y envía Telegram y Web Push. |
| `api` | REST privada (`/news?since=…`, `/stories`, `/sources/health`, `/push/subscribe`), solo con clave. |
| `caddy` | Proxy HTTPS con certificado automático para la IP de la máquina (o subdominio DuckDNS como alternativa). |
| `backup` | `pg_dump` cada noche a Oracle Object Storage (incluido en el plan gratuito; comprobar el cupo en la consola), comprimido y cifrado. |
| `uptime-kuma` | Vigila los servicios y la frescura de cada fuente; avisa por Telegram si algo para. |

Los procesos van separados para que un fallo en el análisis de sentimiento, por ejemplo, **no frene la ingesta**. La ingesta nunca espera al análisis: guarda y sigue.

---

## 3. Fuentes: qué vigilar y con qué frecuencia

### 3.1 Principio: ir al origen

Una noticia de mercado casi siempre **nace** en uno de estos sitios: un registro oficial (SEC, CNMV), una distribuidora de comunicados (Business Wire, GlobeNewswire, PR Newswire), un banco central, un organismo estadístico, una bolsa (suspensiones) o una cuenta en redes. Los medios **llegan después**. Vigilar el origen es la forma gratuita de ganar minutos.

### 3.2 Catálogo por niveles

**Nivel S · Origen, crítico (cada 5–60 s)**

| Fuente | Qué aporta | Método y frecuencia |
|---|---|---|
| SEC EDGAR, últimos registros (8-K, 6-K, 13D/G, Form 4, S-1, 10-Q/K) | Hechos relevantes, compras y ventas de directivos, OPV, resultados oficiales | Atom `getcurrent` filtrado por tipo, cada 10–20 s. Límite de la SEC: 10 peticiones/s, con User-Agent de contacto. Los registros aparecen entre segundos y ~3 min después de aceptarse. |
| Nasdaq Trader, suspensiones de cotización | Una acción suspendida (noticia pendiente, volatilidad) | RSS oficial, **como máximo 1 consulta/min** (lo exigen sus condiciones). |
| Business Wire, GlobeNewswire, PR Newswire, Accesswire, Newsfile | Comunicados de empresas: resultados, fusiones, previsiones, ensayos clínicos | RSS por categoría, cada 15–30 s, con petición condicional. |
| Reserva Federal, BCE, Banco de Inglaterra, Banco de Japón, Banco de España | Tipos de interés, comunicados, discursos | RSS oficiales, cada 60 s; **modo ráfaga** a la hora de cada decisión (§3.4). |
| BLS, BEA, Census (EE. UU.), Eurostat, INE | Empleo, IPC, PIB, ventas minoristas | Calendario oficial más **ráfaga** de 1–2 s alrededor de la hora exacta. |
| CNMV (información privilegiada y OIR) | Hechos relevantes de cotizadas españolas | Su servicio oficial es por **correo en tiempo real**. Se recibe en un buzón propio y se procesa (§3.3). Confirmar si hay RSS. |
| FDA (comunicados, aprobaciones) | Catalizadores de farma y biotecnología | RSS, cada 2–5 min. |
| Anuncios oficiales de los grandes exchanges de cripto | Nuevas monedas, retiradas, incidencias | API o RSS de anuncios, cada 30–60 s. |

**Nivel A · Agencias y medios rápidos (cada 30–120 s)**

- **EE. UU.:** CNBC, MarketWatch, Yahoo Finance, Investing.com, Seeking Alpha (Market Currents), Benzinga (titulares RSS públicos), AP Business, Fox Business, Barron's y WSJ (titulares).
- **Europa y España:** Expansión, Cinco Días, El Economista, Bolsamanía, Europa Press Economía, Financial Times (titulares).
- **Cripto:** CoinDesk, Cointelegraph, The Block, Decrypt.

**Nivel B · Redes y comunidades (tiempo real o 1–5 min)**

| Fuente | Método | Nota |
|---|---|---|
| **Bluesky** | **Jetstream** (WebSocket público y gratuito), filtrado por una lista de cuentas de noticias y palabras clave | Gratis y en tiempo real. Bluesky recuerda que el contenido público no da licencia de reutilización: se guarda enlace y extracto. |
| Canales públicos de Telegram de noticias de mercado | Vista previa web pública (`t.me/s/canal`), cada 30–60 s | Zona gris en sus condiciones. Solo canales públicos, a baja frecuencia y siempre como **Rumor** hasta que se contraste. |
| Reddit (r/stocks, r/wallstreetbets, r/CryptoCurrency…) | RSS público de cada subreddit, cada 2–5 min | La API gratuita es solo para uso **no comercial**. Si Inversum se monetiza, hace falta acuerdo con Reddit o dejar de usarla. |
| Mastodon (instancias financieras) | API pública | Poco volumen; opcional. |

**Nivel C · Agregadores de contraste (cada 5–15 min)**

- **GDELT DOC 2.0:** índice mundial de noticias en más de 65 idiomas, gratuito y sin clave, que se actualiza cada 15 minutos. **No sirve para ser el primero**, pero sí para **contrastar** (cuántos medios del mundo cuentan lo mismo) y para cubrir medios sin RSS.
- **Google News RSS por búsqueda:** consultas por empresa vigilada (`"NVIDIA" when:1h`), para el contraste y para las empresas de la lista de favoritos de los usuarios.

**Nivel D · Datos de contexto (cada 15 min a diario)**

- Calendario económico: semana actual en JSON público, no oficial, más los calendarios oficiales de BLS, BEA, Fed y BCE.
- Calendario de resultados empresariales.
- Mercados de predicción (Polymarket, Kalshi): probabilidad de eventos macro como señal complementaria (opcional).

> **Cifra objetivo de arranque:** unas 60 fuentes en la fase 1 y 150–250 en la fase 4. Cada fuente es **una fila en la base de datos** (§5), no código: añadir una nueva consiste en insertar su URL, tipo, nivel y frecuencia.

### 3.3 Recolectores necesarios

1. **RSS/Atom** (ya existe; se amplía con petición condicional y lectura en streaming).
2. **JSON/REST** (EDGAR, GDELT, anuncios de exchanges).
3. **HTML** con selectores por fuente, solo donde no haya feed y lo permitan `robots.txt` y las condiciones del sitio.
4. **WebSocket** (Bluesky Jetstream; más adelante, fuentes de pago).
5. **WebSub/PubSubHubbub:** si un feed declara un *hub*, nos suscribimos y nos **avisan al publicar**. Es latencia casi cero y gratis.
6. **Correo entrante** (CNMV y boletines que solo se publican por email): buzón dedicado leído por IMAP o por una ruta gratuita de correo entrante, y procesado como cualquier otra fuente.

### 3.4 Planificación inteligente

- **Frecuencia adaptativa:** cada fuente aprende cada cuánto publica de verdad.
  - Si en las últimas 2 h ha publicado cada 30 s, se consulta cada 10–15 s.
  - Si lleva horas callada, se espacia hasta su máximo.
  - Siempre dentro de los límites de la fuente.
- **Horario de mercado:** más frecuencia en sesión (y en preapertura y postcierre en EE. UU.) y menos de noche y en fin de semana, salvo cripto, que es 24/7.
- **Modo ráfaga:** para cada evento programado (dato de IPC, decisión de la Fed, resultados de una empresa grande), desde 30 s antes hasta 3 min después se consulta la página o feed exacto cada 1–2 s. Así se gana a los medios en los datos macro.
- **Petición condicional** (`ETag` / `If-Modified-Since`): si no hay nada nuevo, la respuesta es mínima y la fuente no se carga.
- **Cortesía:** como máximo 1–2 conexiones por dominio, *jitter* aleatorio y User-Agent identificable con contacto. **Si una fuente nos bloquea, se respeta y se desactiva**: no se usan proxies para saltarse bloqueos.
- **Circuit breaker por fuente** (ya existe): tras varios fallos se espacia y se avisa en el panel de salud.

---

## 4. Procesamiento: de la noticia bruta a la historia contrastada

### 4.1 Pasos por cada noticia

1. **Guardar en bruto** (`raw_items`), con `first_seen_at` al milisegundo: es la prueba de cuándo la vimos.
2. **Normalizar:**
   - URL canónica, sin parámetros de seguimiento.
   - Título y extracto limpios.
   - Fecha de publicación de la fuente frente a fecha de detección.
3. **Huella:**
   - Hash exacto (URL y título) para descartar repetidos al instante.
   - **SimHash/MinHash** del texto para detectar copias casi idénticas: la misma nota de agencia publicada en 30 webs.
4. **Idioma:** se detecta el idioma (para filtrar y para elegir el modelo de análisis). **No se traduce:** la noticia se guarda y se muestra en su idioma original. Las etiquetas que genera la app (tipo de noticia, estado, impacto) sí aparecen en español porque son de la interfaz.
5. **Entidades:**
   - Tickers (extractor actual, ampliado con la lista de emisores de la SEC, tickers europeos y alias como «la Fed» o «Nvidia»).
   - Personas, países, organismos.
6. **Clasificación del tipo de noticia** con reglas y modelo: resultados, previsiones, fusiones y adquisiciones, regulación, aprobación FDA, suspensión, insiders, dato macro, banco central, hackeo o incidencia cripto, demanda, rumor…
7. **Sentimiento financiero:** modelo local tipo FinBERT, en CPU, combinado con las reglas actuales.
8. **Vector semántico:** modelo multilingüe pequeño de *embeddings* (384 dimensiones), guardado en `pgvector`.

Todo esto es **local y gratuito**. En la máquina ARM se procesan decenas de noticias por segundo, de sobra para el volumen previsto.

### 4.2 Agrupar en historias

Una **historia** es un mismo hecho contado por varias fuentes.

- **Candidatas:** historias de las últimas 48 h que comparten algún ticker o entidad.
- **Similitud:** coseno de los vectores, más coincidencia de entidades y cercanía temporal.
- **Unir:** si la similitud supera el umbral se une; si no, nace una historia nueva.
- **Ajuste fino:** el umbral se calibra con un conjunto de unas 300 parejas etiquetadas a mano (§9).
- **Titular y resumen:** el título de la historia es el de su fuente más fiable; el resumen se genera al pasar el umbral de importancia (§4.5).

### 4.3 Contraste: cuánto nos podemos fiar

Para cada historia se calcula:

- **Fuentes independientes:** las copias de una misma nota de agencia cuentan como **una**, gracias a la huella SimHash y al origen declarado.
- **Fuente primaria:** si hay confirmación de origen (SEC, comunicado oficial, banco central, bolsa, organismo estadístico).
- **Reputación de cada fuente:** nivel inicial (S/A/B/C) que se ajusta con el historial (§4.6).
- **Contradicciones:** cifras distintas para un mismo dato (BPA, ingresos, tipo de interés) o un desmentido explícito («niega», «denies», «desmiente»).

**Estados visibles para el usuario:**

| Estado | Regla | Cómo se muestra |
|---|---|---|
| **Rumor** | Solo redes o una fuente de baja reputación | Etiqueta gris «Sin confirmar» |
| **Publicado** | 1 medio fiable | Normal |
| **Contrastado** | ≥ 2 medios independientes fiables | Marca «Contrastado · N fuentes» |
| **Oficial** | Confirmado por fuente primaria | Marca «Oficial», con enlace al documento original |
| **Desmentido / en disputa** | Desmentido o cifras contradictorias | Aviso visible |

Cada historia muestra su **cronología**: quién lo dijo primero y cuándo se fue confirmando. Esto es «contrastar» de forma transparente y es una gran baza para dar confianza al usuario.

### 4.4 Confirmación por el mercado

Cruzando con los precios que la app ya recoge: si en los 1–5 minutos siguientes el ticker se mueve de forma anómala (variación o volumen > 2–3 desviaciones de lo normal), la historia muestra «El mercado reacciona: NVDA −3,2 % en 5 min». Esto confirma la relevancia y alimenta la puntuación.

### 4.5 Puntuación de impacto (0–100)

Combinación ponderada de:

- **Tipo de noticia:** suspensión, fusión, resultados o banco central pesan más que una opinión.
- **Tamaño del activo:** capitalización o volumen habitual.
- **Nivel y reputación de la fuente,** y estado de contraste.
- **Novedad:** ¿es algo nuevo o una actualización de una historia ya conocida?
- **Velocidad de propagación:** cuántas fuentes se suman por minuto.
- **Reacción del mercado** (§4.4).
- **Interés de los usuarios:** cuántos tienen el activo en favoritos.

El resumen de cada historia es **extractivo**: el titular y el extracto de su fuente más fiable, sin reescribir nada.

*Opción desactivada, para más adelante:* resúmenes generados con IA en la nube gratuita solo para las 100–300 historias más importantes del día (según fuentes comunitarias, los cupos gratuitos rondan 500 peticiones/día en Gemini Flash-Lite y 1.000/día en Groq; cambian a menudo). Nada del sistema depende de ello.

### 4.6 Reputación que aprende

Cada vez que una historia en *Rumor* acaba *Oficial* o *Desmentida*, se actualiza la fiabilidad de las fuentes que la dieron primero. Con semanas de historial, la app sabe qué cuentas o medios aciertan y cuáles no.

---

## 5. Base de datos

PostgreSQL 16 con `pgvector` y `pg_trgm`. Tablas principales:

| Tabla | Contenido clave |
|---|---|
| `sources` | id, nombre, url, tipo de recolector, nivel S/A/B/C/D, frecuencia mín./máx., límites, idioma, región, activa, reputación |
| `source_fetches` | fuente, hora, estado HTTP, ms, nuevas, ETag; para la salud y la latencia (se conserva 14 días) |
| `raw_items` | contenido bruto tal cual llegó, fuente, `first_seen_at`, hash; se conserva 30–90 días |
| `articles` | noticia normalizada: título y extracto en su idioma original, URL canónica, `published_at`, `first_seen_at`, idioma, simhash, embedding, sentimiento, tipo, `story_id` |
| `article_entities` | artículo, entidad (ticker, persona, país, organismo), relevancia |
| `stories` | titular, resumen extractivo, estado de contraste, nº fuentes independientes, primaria sí/no, impacto, primera fuente, `first_seen_at`, reacción de mercado |
| `story_events` | cronología: «fuente X se suma», «pasa a Oficial», «desmentido» |
| `scheduled_events` | calendario macro y de resultados: hora, país, previsión, anterior, dato real, fuente oficial |
| `alert_rules` | reglas por usuario: tickers, tipos, impacto mínimo, canales |
| `deliveries` | qué alerta se envió a quién, por qué canal y cuándo (sin duplicados) |
| `push_subscriptions` / `telegram_links` | suscripciones de notificaciones de cada usuario |

**Índices:**

- `(first_seen_at DESC)`.
- GIN en entidades y en `pg_trgm` del título.
- HNSW en `embedding`.
- Parciales para historias activas (últimas 48 h).

**Volumen estimado:**

- Entrada: 10.000–30.000 artículos al día. Con unos 3 KB por artículo (incluido el vector), son 30–90 MB/día y **11–33 GB/año**.
- Cabe de sobra en 200 GB. Además, a los 90 días se borra el bruto y se conservan las historias y los artículos.

**Copias de seguridad:** `pg_dump` cada noche, cifrado, a Oracle Object Storage, con 7 copias diarias y 4 semanales. Se hace una **prueba de restauración mensual**.

---

## 6. Entrega en tiempo real

1. **En la web:**
   - El navegador consulta `trade-zeta-azure.vercel.app/api/feed/latest?since=…` cada 5 s (solo con la pestaña visible).
   - Vercel responde desde su caché compartida (`s-maxage=5`); como mucho una vez cada 5 s pide al motor lo nuevo.
   - Retraso añadido en la web: **≤ 10 s**. Las alertas de Telegram y push no pasan por aquí y son instantáneas.
   - Cada noticia muestra **«detectada hace 12 s»**, calculado con la hora de detección del motor.
2. **Bot de Telegram (prioridad 1 en alertas):**
   - Gratis, instantáneo y muy usado por inversores.
   - El usuario vincula su cuenta y elige activos, tipos de noticia e impacto mínimo.
3. **Notificaciones push (PWA):**
   - Con claves VAPID propias y sin servicios de terceros. Funcionan con el dominio `vercel.app`: el navegador se suscribe en la web, Vercel pasa la suscripción al motor y el motor envía las notificaciones directamente.
   - En iPhone solo funcionan si el usuario **añade la web a la pantalla de inicio** (iOS 16.4 o posterior), y el permiso se pide tras pulsar un botón.
   - Hay que verificar el comportamiento en la UE antes de prometerlo.
4. **Resumen por correo** diario o semanal (opcional, más adelante).

**Antirruido:**

- Una historia genera **una** alerta y luego solo actualizaciones importantes (pasa a Oficial, desmentido, reacción del mercado).
- Límite de alertas por hora y usuario.
- Horas de silencio configurables.

---

## 7. Integración con la web actual

- `/api/feed` en Vercel pide al motor `GET /news?since=…` con un tiempo máximo de 1,5 s.
  - **Si no responde, usa el código actual** (lectura directa de RSS): degradación elegante, sin pantalla vacía.
- El componente «Última hora» consulta `/api/feed/latest` cada 5 s (con caché compartida en Vercel) y añade las noticias con una animación discreta.
- La ficha de cada noticia muestra el estado de contraste, la cronología de fuentes, el enlace al documento oficial y la reacción del mercado.
- **Panel de salud de fuentes** (ampliación del actual «En directo»): fuentes activas, última noticia de cada una y latencia media.
- **Página de alertas:** reglas, conexión con Telegram y activación de push.

---

## 8. Operación y fiabilidad

| Riesgo | Mitigación |
|---|---|
| Oracle reclama la máquina por estar «inactiva» (CPU, red y RAM por debajo del 20 % durante 7 días) | Pasar la cuenta a *Pay As You Go*: sigue siendo gratis dentro de los límites y, según varias guías, el reclamo por inactividad solo afecta a cuentas gratuitas (confirmarlo en la documentación de Oracle). Además, los modelos locales mantienen un uso real de CPU. **No** se generan cargas artificiales. |
| No hay capacidad ARM gratuita en la región | Reintentar en otra franja o región al crear la cuenta. Alternativa temporal: el e2-micro gratuito de Google Cloud (1 núcleo compartido y 1 GB), solo para la ingesta crítica. |
| Cae la máquina | La web vuelve sola al modo RSS directo. Uptime Kuma, más un vigilante externo gratuito (Worker de Cloudflare cada minuto en su subdominio gratuito `workers.dev`, sin dominio propio), avisa por Telegram. Recuperación desde copia y script de instalación en **< 30 min**. |
| Una fuente cambia de formato o desaparece | Alerta automática de «fuente sin datos en X min», tests de contrato por recolector y panel de salud. |
| Una fuente nos bloquea | Se respeta: se desactiva y se busca una alternativa oficial. |
| Los cupos gratuitos de IA cambian | Dos proveedores con relevo y modo 100 % local sin resúmenes generativos. |
| Picos (día de la Fed, resultados de Nvidia) | La cola en PostgreSQL absorbe el pico y la ingesta nunca espera al análisis. Se prueba con un simulador de carga ×10. |
| Disco lleno | Limpieza automática de `raw_items` y `source_fetches` y alerta al 70 % de uso. |

**Entornos:** `docker compose` también en local, con datos de prueba para desarrollar sin la máquina.

**Despliegue:** GitHub Actions construye las imágenes ARM y la máquina las actualiza con un `pull` (sin SSH abierto al mundo).

---

## 9. Calidad: cómo sabremos que funciona

**Métricas que el propio sistema calcula y muestra en un panel interno:**

| Métrica | Objetivo |
|---|---|
| Latencia de detección p50 / p95, nivel S | < 30 s / < 60 s |
| Latencia de detección p50 / p95, nivel A | < 60 s / < 120 s |
| **Ventaja frente a los medios generalistas** (primera detección frente a cuando CNBC o Yahoo publican la misma historia) | Positiva en > 70 % de las historias con fuente primaria |
| Disponibilidad del motor | ≥ 99,5 % mensual |
| Fuentes sanas | ≥ 95 % |
| Duplicados visibles (misma historia dos veces en el feed) | < 2 % |
| Precisión del agrupado (muestra etiquetada) | ≥ 90 % |
| Alertas que el usuario marca como «no útil» | < 10 % |

**Conjunto de evaluación:** se etiquetan unas 300 parejas de noticias (igual o distinto hecho) y unas 200 noticias por tipo e impacto. Cada cambio en el agrupado o la puntuación se mide con él antes de publicarse.

---

## 10. Legal y buenas prácticas

- **Derechos de autor:** se guarda y muestra **titular, extracto breve y enlace** a la fuente, nunca el artículo completo de un medio. Los documentos oficiales (SEC, bancos centrales, organismos) son públicos y se enlazan.
- **Condiciones de cada fuente:**
  - Respetar `robots.txt`, los límites de frecuencia (SEC: 10 peticiones/s y User-Agent con contacto; Nasdaq: 1/min) y las restricciones de uso.
  - **Reddit:** la API gratuita es solo no comercial; con ingresos hace falta acuerdo o dejar de usarla.
  - **X:** no se hace *scraping*.
  - **Telegram:** solo canales públicos y a baja frecuencia.
- **Atribución:** siempre se muestra la fuente original y su hora.
- **Aviso:** «Información, no asesoramiento financiero» (ya existe). Los rumores se marcan siempre como tales.
- **RGPD:** suscripciones push, Telegram y reglas de alerta son datos personales. Requieren consentimiento, borrado a petición y política de privacidad.

---

## 11. Fases de construcción

Cada fase termina con algo **usable en producción**.

### Fase 0 · Infraestructura (1–2 días)

- Cuenta de Oracle Cloud y máquina ARM con Ubuntu, Docker, cortafuegos y actualizaciones automáticas.
- PostgreSQL con `pgvector`, copias a R2 y prueba de restauración.
- Caddy con HTTPS automático para la IP de la máquina, clave secreta `ENGINE_TOKEN` en Vercel y en el servidor, puertos 80/443 abiertos (nada más) y Uptime Kuma con alertas a Telegram.
- Repositorio: carpeta `engine/` con Docker Compose, migraciones y CI de imágenes ARM.

**Listo cuando:** la máquina responde por HTTPS, la base de datos tiene copia y hay alertas de caída.

### Fase 1 · Ingesta continua (semana 1)

- Planificador, recolectores RSS/Atom/JSON, petición condicional y frecuencia adaptativa.
- **~60 fuentes:** todo el nivel S, menos CNMV, más los medios de nivel A.
- Normalización, huellas, tickers, sentimiento actual y guardado con `first_seen_at`.
- API `/news`. La web de Vercel lee del motor, con relevo automático al modo actual.

**Listo cuando:** 48 h seguidas sin intervención, latencia p95 del nivel S < 60 s y la web mostrando noticias del motor.

### Fase 2 · Tiempo real y alertas (semana 2)

- Actualización automática de la web cada 5 s con caché compartida y «detectada hace X s».
- Bot de Telegram con reglas por activo e impacto.
- Calendario económico y de resultados con **modo ráfaga**.
- Bluesky Jetstream y WebSub.

**Listo cuando:** un dato de IPC o una decisión de la Fed aparecen en la web y en Telegram en < 15 s.

### Fase 3 · Contraste e inteligencia (semana 3)

- Modelos locales: FinBERT (sentimiento) y *embeddings* (similitud). Sin traducción.
- Agrupado en historias, estados *Rumor → Oficial*, cronología y reacción del mercado.
- Puntuación de impacto y resumen extractivo de cada historia.
- Conjunto de evaluación y primera calibración.

**Listo cuando:** precisión del agrupado ≥ 90 % y duplicados visibles < 2 %.

### Fase 4 · Escala y producto (semana 4)

- 150–250 fuentes: Europa, España con CNMV por correo, cripto, GDELT y Google News por empresa.
- Notificaciones push de la PWA y página de alertas.
- Panel de salud de fuentes y panel interno de métricas (§9).
- Reputación que aprende, antirruido y horas de silencio.

**Listo cuando:** se cumplen los objetivos del §9 durante 2 semanas.

### Fase 5 · Continuo

- Añadir fuentes según lo que pidan los usuarios y revisar cada semana las fuentes caídas.
- Recalibrar el umbral de impacto con los «no útil».
- Valorar las mejoras de pago del §12 cuando haya usuarios que las justifiquen.

---

## 12. Cuando haya presupuesto (no necesario para empezar)

| Mejora | Qué aporta | Coste aproximado |
|---|---|---|
| Benzinga en tiempo real (directo o vía Alpaca) | Agencia rápida: 600–900 titulares/día por WebSocket | Comprobar si sigue incluido en la cuenta gratuita de Alpaca; si no, plan de pago |
| Lista curada de cuentas de X | Exclusivas que nacen en X | Pago por uso: unos 0,005 $ por publicación leída |
| Proveedor de registros de la SEC por *push* | Bajar de ~1 min a segundos en EDGAR | Servicios de pago |
| Segunda máquina en otra región | Alta disponibilidad real | ~5 $/mes |

---

## 13. Lo que necesito de ti para empezar

1. **Crear una cuenta de Oracle Cloud.**
   - Pide tarjeta para verificar identidad, pero no cobra si nos mantenemos en Always Free.
   - Recomiendo pasarla a *Pay As You Go* para evitar el reclamo por inactividad, siempre que estés de acuerdo.
2. **Nada más para la dirección:** se usa `trade-zeta-azure.vercel.app`. Si quieres un nombre más bonito sin pagar, puedes cambiarlo en Vercel (Settings → Domains) a otro `*.vercel.app` libre, por ejemplo `inversum.vercel.app`.
3. **Crear un bot de Telegram** con @BotFather (2 minutos). El token se guarda solo en el servidor, nunca en el código.
4. **Un buzón de correo dedicado** para las alertas de la CNMV y otros boletines (fase 4).

Con eso, empiezo por la **Fase 0 y la Fase 1**.

---

## Fuentes consultadas para este plan

- Oracle Always Free y política de inactividad:
  - [Belgavi.AI Lab](https://aicassindra.com/blogs/cloud/oci_free_tier.html)
  - [epifive](https://www.epifive.com/blog/oracle-cloud-always-free-tier-what-you-get)
  - [cloudpicked](https://cloudpicked.com/oracle-cloud-free-tier-guide-en.html)
  - [jason-finance (capacidad ARM)](https://jason-finance.com/en/oracle-out-of-host-capacity/)
- [Neon, límites del plan gratuito](https://neon.com/docs/introduction/free-plan)
- Cloudflare Workers, límites gratuitos:
  - [Límites (repo oficial de docs)](https://github.com/cloudflare/cloudflare-docs/blob/production/src/content/docs/workers/platform/limits.mdx)
  - [Crontap](https://crontap.com/blog/cloudflare-workers-cron-minute-limit)
- [Vercel Cron, uso y precios](https://vercel.com/docs/cron-jobs/usage-and-pricing)
- Vercel:
  - [Límite de espera del proxy (120 s)](https://vercel.com/changelog/cdn-origin-timeout-increased-to-two-minutes)
  - [Plan Hobby](https://vercel.com/docs/plans/hobby)
- [Caddy, HTTPS automático](https://caddyserver.com/docs/automatic-https) y [certificados de IP de Let's Encrypt con Caddy](https://caddy.community/t/testing-new-lets-encrypt-ip-certificates/31577)
- [Google Cloud Free Tier](https://docs.cloud.google.com/free)
- SEC EDGAR:
  - [Acceso a datos](https://www.sec.gov/os/accessing-edgar-data)
  - [Límite de peticiones](https://www.sec.gov/oit/announcement/new-rate-control-limits)
  - [Latencia del feed (edgrapi)](https://edgrapi.com/blog/sec-edgar-rss-feed)
  - [signal8](https://signal8.ai/developer/streams/edgar-rss-vs-websocket)
- [Nasdaq Trader, RSS de suspensiones](https://nasdaqtrader.com/Trader.aspx?id=TradeHaltRSS)
- Distribuidoras de comunicados:
  - [PR Newswire RSS](https://prnewswire.com/rss/)
  - [Business Wire, opciones de feed](https://businesswire.com/help/feed-options)
- Bancos centrales:
  - [BCE / Supervisión, RSS](https://www.bankingsupervision.europa.eu/home/html/rss.en.html)
  - [Banco de Inglaterra, RSS](https://www.bankofengland.co.uk/rss/publications)
- CNMV:
  - [Información privilegiada](https://www.cnmv.es/portal/Informacion-privilegiada/Consulta-IP)
  - [Otra información relevante](https://www.cnmv.es/portal/otra-informacion-relevante/consulta-oir)
- [GDELT DOC 2.0](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/)
- Bluesky Jetstream:
  - [Documentación oficial](https://docs.bsky.app/blog/jetstream)
  - [Simon Willison](https://simonwillison.net/2024/Nov/20/bluesky-websocket-firehose/)
- [Telegram, vista previa pública](https://dev.to/perufitlife/how-to-scrape-public-telegram-channels-without-the-api-login-or-mtproto-4438)
- [Reddit, API en 2026](https://data365.co/blog/reddit-api-pricing)
- [Calendario económico (feed semanal)](https://nexusfi.com/showthread.php?p=907345)
- Cupos gratuitos de IA:
  - [Gemini rate limits](https://ai.google.dev/gemini-api/docs/rate-limits)
  - [Gemini, lectura comunitaria](https://www.memetik.ai/guides/gemini-api-free-tier-limits)
  - [Groq rate limits](https://console.groq.com/docs/rate-limits)
- Web Push en iOS:
  - [Apple](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers)
  - [Pushpad](https://pushpad.xyz/blog/ios-special-requirements-for-web-push-notifications)
- X API, pago por uso:
  - [Documentación de precios](https://docs.x.com/x-api/getting-started/pricing)
  - [Open Terms Archive](https://opentermsarchive.org/en/memos/x-replaces-its-dollar200-entry-level-api-plan-with-a-pay-per-use-model/)
- [Alpaca, noticias en tiempo real](https://docs.alpaca.markets/docs/streaming-real-time-news)

*Los límites de los planes gratuitos cambian con frecuencia. Los que proceden de fuentes no oficiales están marcados para comprobarlos en la consola de cada servicio antes de depender de ellos.*
