"use client";
import { memo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MessageSquarePlus, Send } from "lucide-react";
import { useSession } from "@/components/providers/Session";
import { useUI } from "@/components/providers/UIState";
import type { NewsAttachment } from "@/lib/social";
import type { AssetQuote, FeedItem } from "@/lib/types";
import { newsBadge } from "@/lib/humanize";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { TickerPill } from "@/components/ui/TickerPill";
import { Tag } from "@/components/ui/Tag";
import { SourceIcon, sourceName } from "@/components/ui/SourceIcon";
import { cn } from "@/lib/utils";

const TAG_LABEL: Partial<Record<FeedItem["tags"][number], string>> = { MACRO: "Economía", EARNINGS: "Resultados", REGULATORY: "Regulación", "M&A": "Compras y fusiones", CRYPTO: "Cripto" };

function FeedCardImpl({ item, quotes, dense = false }: { item: FeedItem; quotes: Record<string, AssetQuote>; dense?: boolean }) {
  const [open, setOpen] = useState(false);
  const { t, requireAuth } = useSession();
  const { openComposer, openShare } = useUI();
  const badge = newsBadge(item);
  const card = (): NewsAttachment => ({
    kind: "news",
    id: item.id,
    title: item.title,
    source: item.source,
    url: item.url,
    publishedAt: item.publishedAt,
    tickers: item.tickers.slice(0, 4),
    sentiment: item.sentiment,
    impact: item.impact,
    demo: item.quality === "demo" || undefined,
  });
  const external = /^https?:\/\//.test(item.url);
  const topics = item.tags.filter((t) => TAG_LABEL[t]).map((t) => TAG_LABEL[t]);
  return (
    <article className={cn("animate-fade-in border-b border-line-soft px-4 transition-colors last:border-0 hover:bg-hover", dense ? "py-3.5" : "py-4")}>
      <div className="flex items-center gap-2 text-xs text-dim">
        <SourceIcon item={item} size={18} />
        <span className="truncate text-fg">{sourceName(item)}</span>
        <span aria-hidden>·</span>
        <TimeAgo iso={item.publishedAt} />
        {item.quality === "demo" && (
          <span className="rounded-[3px] bg-hover px-1.5 py-0.5 text-[10px]" title="Titular de ejemplo generado automáticamente mientras las fuentes reales no responden">
            {t("common.example")}
          </span>
        )}
        <Tag tone={badge.tone} className="ml-auto">
          {t(badge.label === "Clave" ? "news.key" : badge.label === "Positivo" ? "news.bull" : badge.label === "Negativo" ? "news.bear" : "news.neutral")}
        </Tag>
      </div>
      <h3 className={cn("mt-2 font-medium leading-snug text-[#E8EAEE]", dense ? "text-[15px]" : "text-base")}>{item.title}</h3>
      {item.tickers.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {item.tickers.slice(0, 4).map((t) => (
            <TickerPill key={t} symbol={t} quote={quotes[t]} />
          ))}
        </div>
      )}
      {open && (
        <div className="mt-3 animate-fade-in space-y-2 text-sm leading-relaxed text-muted">
          {item.summary && <p>{item.summary}</p>}
          {(topics.length > 0 || item.author) && (
            <p className="text-xs text-dim">
              {topics.length > 0 && <>Temas: {topics.join(", ")}</>}
              {item.author && <> · {item.author}</>}
            </p>
          )}
          {external ? (
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-brand-text hover:underline">
              Leer en {sourceName(item)} <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          ) : item.url.startsWith("/") ? (
            <Link href={item.url} className="inline-flex items-center gap-1 text-xs font-medium text-brand-text hover:underline">
              Ver perfil del autor <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </div>
      )}
      <div className="mt-2 flex items-center gap-3">
        <button onClick={() => setOpen((v) => !v)} className="text-xs text-dim hover:text-strong" aria-expanded={open}>
          {open ? (t.lang === "en" ? "Show less" : "Ver menos") : t.lang === "en" ? "More details" : "Ver más detalles"}
        </button>
        {item.sourceType !== "community" && (
          <span className="ml-auto flex items-center gap-1">
            <button onClick={() => requireAuth() && openComposer({ attachment: card() })} className="inline-flex h-7 items-center gap-1 rounded px-1.5 text-xs text-dim hover:bg-hover hover:text-strong" title={t("post.comment")}>
              <MessageSquarePlus className="h-3.5 w-3.5" /> <span className="hidden sm:inline">{t("post.comment")}</span>
            </button>
            <button onClick={() => requireAuth() && openShare(card())} className="inline-flex h-7 items-center gap-1 rounded px-1.5 text-xs text-dim hover:bg-hover hover:text-strong" title={t("post.share")}>
              <Send className="h-3.5 w-3.5" />
            </button>
          </span>
        )}
      </div>
    </article>
  );
}

export const FeedCard = memo(FeedCardImpl);
