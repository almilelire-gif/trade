-- Inversum · motor de noticias · esquema inicial (fase 1)

CREATE TABLE IF NOT EXISTS sources (
  id              text PRIMARY KEY,
  label           text NOT NULL,
  url             text NOT NULL,
  kind            text NOT NULL DEFAULT 'rss',          -- rss | atom (mismo parser)
  source_type     text NOT NULL DEFAULT 'news',         -- news | filing | social
  tier            text NOT NULL,                        -- S | A | B | C
  min_interval_s  integer NOT NULL,
  max_interval_s  integer NOT NULL,
  enabled         boolean NOT NULL DEFAULT true,
  origin          text NOT NULL DEFAULT 'manual',       -- catalog (desde catalog.ts) | manual (añadida a mano en la BD)
  etag            text,
  last_modified   text,
  last_ok_at      timestamptz,
  last_error_at   timestamptz,
  last_error      text,
  consecutive_failures integer NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- Registro de cada consulta: salud y latencia de las fuentes (se conserva 14 días).
CREATE TABLE IF NOT EXISTS source_fetches (
  id          bigserial PRIMARY KEY,
  source_id   text NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  fetched_at  timestamptz NOT NULL DEFAULT now(),
  status      integer,
  duration_ms integer,
  items       integer NOT NULL DEFAULT 0,
  new_items   integer NOT NULL DEFAULT 0,
  error       text
);
CREATE INDEX IF NOT EXISTS source_fetches_source_time ON source_fetches (source_id, fetched_at DESC);

-- Noticias normalizadas. first_seen_at = cuándo la detectamos (al milisegundo).
CREATE TABLE IF NOT EXISTS articles (
  id              text PRIMARY KEY,                     -- hash de URL canónica
  source_id       text NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  source_label    text NOT NULL,
  source_type     text NOT NULL,
  tier            text NOT NULL,
  title           text NOT NULL,
  summary         text NOT NULL DEFAULT '',
  url             text NOT NULL,
  canonical_url   text NOT NULL,
  author          text,
  category        text NOT NULL,
  tickers         text[] NOT NULL DEFAULT '{}',
  tags            text[] NOT NULL DEFAULT '{}',
  sentiment       text NOT NULL,
  sentiment_score real NOT NULL DEFAULT 0,
  impact          text NOT NULL,
  published_at    timestamptz,
  first_seen_at   timestamptz NOT NULL DEFAULT now(),
  backfill        boolean NOT NULL DEFAULT false,       -- llegó en la primera lectura de la fuente
  raw             jsonb
);
CREATE INDEX IF NOT EXISTS articles_first_seen ON articles (first_seen_at DESC);
CREATE INDEX IF NOT EXISTS articles_tickers ON articles USING gin (tickers);
CREATE INDEX IF NOT EXISTS articles_source_time ON articles (source_id, first_seen_at DESC);
