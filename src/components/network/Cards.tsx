"use client";
// Tarjetas adjuntas: noticia, operación, gráfico, activo y publicación compartida.
// Se usan en publicaciones, citas y mensajes directos.
import Link from "next/link";
import { ArrowUpRight, BadgeCheck, LineChart, Repeat2 } from "lucide-react";
import type { ChartAttachment, NewsAttachment, PostView, PublicUser } from "@/lib/social";
import type { AssetQuote, TradeView } from "@/lib/types";
import { ASSET_MAP } from "@/lib/assets";
import { useMarket } from "@/hooks/queries";
import { useMoney } from "@/hooks/useMoney";
import { useUI } from "@/components/providers/UIState";
import { useT } from "@/components/providers/Session";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { Avatar } from "@/components/ui/Avatar";
import { Change } from "@/components/ui/Price";
import { Sparkline } from "@/components/ui/Sparkline";
import { SourceIcon, sourceName } from "@/components/ui/SourceIcon";
import { Tag } from "@/components/ui/Tag";
import { TickerPill } from "@/components/ui/TickerPill";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { cn } from "@/lib/utils";
import { RichText } from "./RichText";

export function SideBadge({ side, size = "sm" }: { side: "BUY" | "SELL"; size?: "sm" | "md" }) {
  const t = useT();
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-[3px] font-semibold uppercase tracking-[0.04em]",
        size === "md" ? "h-7 px-3 text-xs" : "h-[22px] px-2 text-[11px]",
        side === "BUY" ? "bg-bull-strong/15 text-bull" : "bg-bear-strong/15 text-bear",
      )}
    >
      {side === "BUY" ? t("common.buy") : t("common.sell")}
    </span>
  );
}

/** Insignias junto al nombre: cuenta oficial o perfil de ejemplo. */
export function UserBadges({ user }: { user: Pick<PublicUser, "isOfficial" | "isSample"> }) {
  const t = useT();
  if (user.isOfficial) return <BadgeCheck className="h-4 w-4 shrink-0 text-brand-text" aria-label={t("common.official")} />;
  if (user.isSample)
    return (
      <span className="shrink-0 rounded-[3px] bg-hover px-1.5 py-px text-[10px] text-dim" title={t("common.sampleHint")}>
        {t("common.example")}
      </span>
    );
  return null;
}

const HORIZON: Record<TradeView["horizon"], { es: string; en: string }> = {
  INTRADAY: { es: "Horas", en: "Hours" },
  SWING: { es: "Días/semanas", en: "Days/weeks" },
  LONG_TERM: { es: "Meses", en: "Months" },
};

export function NewsCard({ news, quotes }: { news: NewsAttachment; quotes: Record<string, AssetQuote> }) {
  const t = useT();
  const external = /^https?:\/\//.test(news.url);
  const impact = news.impact === "high" ? { tone: "warn" as const, es: "Alto impacto", en: "High impact" } : null;
  return (
    <div className="rounded-md border border-line bg-canvas p-3.5">
      <div className="flex items-center gap-2 text-xs text-dim">
        <SourceIcon item={{ url: news.url, source: news.source, sourceType: "news" }} size={18} />
        <span className="truncate text-fg">{sourceName(news)}</span>
        <span aria-hidden>·</span>
        <TimeAgo iso={news.publishedAt} />
        {news.demo && <span className="rounded-[3px] bg-hover px-1.5 py-0.5 text-[10px]">{t("common.example")}</span>}
        {impact && (
          <Tag tone={impact.tone} className="ml-auto">
            {impact[t.lang]}
          </Tag>
        )}
      </div>
      <p className="mt-2 text-[15px] font-medium leading-snug text-strong">{news.title}</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {news.tickers.slice(0, 4).map((s) => (
          <TickerPill key={s} symbol={s} quote={quotes[s]} />
        ))}
        {external && (
          <a href={news.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-brand-text hover:underline">
            {t("post.readAt", { source: sourceName(news) })} <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </div>
  );
}

export function TradeCard({ trade, quotes, compact = false }: { trade: TradeView | null | undefined; quotes: Record<string, AssetQuote>; compact?: boolean }) {
  const t = useT();
  const { openAsset } = useUI();
  const money = useMoney();
  if (!trade) return <div className="rounded-md border border-line bg-canvas p-3.5 text-sm text-dim">{t("post.tradeMissing")}</div>;
  const live = quotes[trade.symbol];
  const current = live?.price ?? trade.currentPrice;
  const closed = trade.status === "CLOSED";
  const pnl = closed ? trade.pnlPct : trade.side === "BUY" ? (current / trade.entryPrice - 1) * 100 : (1 - current / trade.entryPrice) * 100;
  return (
    <div className="rounded-md border border-line bg-canvas p-3.5">
      <button
        onClick={(e) => {
          e.stopPropagation();
          openAsset(trade.symbol);
        }}
        className="group flex w-full items-center gap-3 text-left"
      >
        <AssetLogo symbol={trade.symbol} size={36} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium text-strong group-hover:underline">{live?.name ?? ASSET_MAP[trade.symbol]?.name ?? trade.symbol}</span>
          <span className="num text-xs text-dim">
            {trade.symbol} · {closed ? t("post.closed") : t("post.open")}
          </span>
        </span>
        <SideBadge side={trade.side} />
      </button>
      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
        <div>
          <dt className="text-xs text-dim">{t("post.entry")}</dt>
          <dd className="num mt-0.5 text-sm font-medium text-fg">{money.fmt(trade.entryPrice, trade.symbol)}</dd>
        </div>
        <div>
          <dt className="text-xs text-dim">{t("post.horizon")}</dt>
          <dd className="mt-0.5 text-sm font-medium text-fg">{HORIZON[trade.horizon][t.lang]}</dd>
        </div>
        <div>
          <dt className="text-xs text-dim">{closed ? t("post.result") : t("post.sinceEntry")}</dt>
          <dd className="mt-0.5 text-sm font-medium">
            <Change value={pnl} digits={1} />
          </dd>
        </div>
      </dl>
      {!compact && trade.thesis && <p className="mt-3 text-sm leading-relaxed text-soft">{trade.thesis}</p>}
    </div>
  );
}

export function ChartCard({ chart, quotes }: { chart: ChartAttachment; quotes: Record<string, AssetQuote> }) {
  const t = useT();
  const { openAsset } = useUI();
  const money = useMoney();
  const q = quotes[chart.symbol];
  const data = q ? (chart.range === "24h" ? q.spark : q.history) : [];
  const since = q && chart.price ? (q.price / chart.price - 1) * 100 : null;
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        openAsset(chart.symbol);
      }}
      className="group block w-full rounded-md border border-line bg-canvas p-3.5 text-left transition-colors hover:border-line-strong"
      title={t("post.openChart")}
    >
      <div className="flex items-center gap-3">
        <AssetLogo symbol={chart.symbol} size={32} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium text-strong group-hover:underline">{q?.name ?? ASSET_MAP[chart.symbol]?.name ?? chart.symbol}</span>
          <span className="flex items-center gap-1.5 text-xs text-dim">
            <LineChart className="h-3.5 w-3.5" /> {chart.range === "24h" ? t("post.chart24h") : t("post.chart1m")}
          </span>
        </span>
        <span className="text-right">
          <span className="num block text-sm font-medium text-fg">{money.fmt(q?.price ?? chart.price, chart.symbol, q?.decimals)}</span>
          {q && <Change value={chart.range === "24h" ? q.change1d : q.change1m} digits={2} className="text-xs" />}
        </span>
      </div>
      <div className="mt-3">
        {data.length > 1 ? <Sparkline data={data} width={520} height={110} className="h-auto w-full" /> : <div className="h-[110px] animate-pulse rounded bg-hover" />}
      </div>
      {chart.price > 0 && (
        <p className="mt-2 text-xs text-dim">
          <span className="num text-muted">{money.fmt(chart.price, chart.symbol, q?.decimals)}</span> {t("post.priceAtPost")}
          {since != null && (
            <>
              {" · "}
              <Change value={since} digits={1} /> {t("post.sinceThen")}
            </>
          )}
        </p>
      )}
    </button>
  );
}

/** Tarjeta compacta de activo (mensajes directos). */
export function TickerCard({ symbol, quotes }: { symbol: string; quotes: Record<string, AssetQuote> }) {
  const { openAsset } = useUI();
  const money = useMoney();
  const q = quotes[symbol];
  return (
    <button onClick={() => openAsset(symbol)} className="flex w-full items-center gap-3 rounded-md border border-line bg-canvas p-3 text-left transition-colors hover:border-line-strong">
      <AssetLogo symbol={symbol} size={32} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-strong">{q?.name ?? ASSET_MAP[symbol]?.name ?? symbol}</span>
        <span className="num text-xs text-dim">{symbol}</span>
      </span>
      {q && <Sparkline data={q.spark} width={64} height={24} />}
      {q && (
        <span className="text-right">
          <span className="num block text-sm text-fg">{money.fmt(q.price, symbol, q.decimals)}</span>
          <Change value={q.change1d} digits={1} className="text-xs" />
        </span>
      )}
    </button>
  );
}

/** Publicación incrustada (citas y mensajes). */
export function PostEmbed({ post, quotes }: { post: PostView | null | undefined; quotes: Record<string, AssetQuote> }) {
  const t = useT();
  if (!post) return <div className="rounded-md border border-line p-3 text-sm text-dim">{t("post.deleted")}</div>;
  const inner = !post.body && post.repostOf ? post.repostOf : post;
  return (
    <Link href={`/post/${inner.id}`} onClick={(e) => e.stopPropagation()} className="block rounded-md border border-line p-3 transition-colors hover:border-line-strong">
      <div className="flex items-center gap-2 text-xs">
        {inner !== post && <Repeat2 className="h-3.5 w-3.5 text-dim" />}
        <Avatar name={inner.author.username} size={20} />
        <span className="truncate font-medium text-strong">{inner.author.displayName}</span>
        <UserBadges user={inner.author} />
        <span className="truncate text-dim">
          @{inner.author.username} · <TimeAgo iso={inner.createdAt} />
        </span>
      </div>
      {inner.body && (
        <p className="mt-1.5 line-clamp-4 text-sm leading-relaxed text-fg">
          <RichText text={inner.body} />
        </p>
      )}
      {inner.attachment && (
        <div className="mt-2">
          <AttachmentView post={inner} quotes={quotes} compact />
        </div>
      )}
    </Link>
  );
}

export function AttachmentView({ post, quotes, compact }: { post: PostView; quotes: Record<string, AssetQuote>; compact?: boolean }) {
  const a = post.attachment;
  if (!a) return null;
  if (a.kind === "news") return <NewsCard news={a} quotes={quotes} />;
  if (a.kind === "trade") return <TradeCard trade={post.trade} quotes={quotes} compact={compact} />;
  return <ChartCard chart={a} quotes={quotes} />;
}

/** Atajo para obtener cotizaciones en componentes que solo las leen. */
export function useQuotes() {
  return useMarket().map;
}
