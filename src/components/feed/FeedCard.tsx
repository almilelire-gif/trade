"use client";
import { memo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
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
  const badge = newsBadge(item);
  const external = /^https?:\/\//.test(item.url);
  const topics = item.tags.filter((t) => TAG_LABEL[t]).map((t) => TAG_LABEL[t]);
  return (
    <article className={cn("animate-fade-in border-b border-line/50 px-5 transition-colors last:border-0 hover:bg-elevated/30", dense ? "py-4" : "py-5")}>
      <div className="flex items-center gap-2 text-xs text-dim">
        <SourceIcon item={item} size={20} />
        <span className="truncate font-medium text-muted">{sourceName(item)}</span>
        <span aria-hidden>·</span>
        <TimeAgo iso={item.publishedAt} />
        {item.quality === "demo" && (
          <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px]" title="Titular de ejemplo generado automáticamente mientras las fuentes reales no responden">
            Ejemplo
          </span>
        )}
        <Tag tone={badge.tone} className="ml-auto">
          {badge.label}
        </Tag>
      </div>
      <h3 className={cn("mt-2 font-semibold leading-snug text-fg", dense ? "text-[15px]" : "text-base")}>{item.title}</h3>
      {item.tickers.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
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
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:underline">
              Leer en {sourceName(item)} <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          ) : item.url.startsWith("/") ? (
            <Link href={item.url} className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:underline">
              Ver perfil del autor <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </div>
      )}
      <button onClick={() => setOpen((v) => !v)} className="mt-2 text-xs font-medium text-dim hover:text-fg" aria-expanded={open}>
        {open ? "Ver menos" : "Ver más detalles"}
      </button>
    </article>
  );
}

export const FeedCard = memo(FeedCardImpl);
