"use client";
import { memo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ExternalLink, FileText, MessageSquare, Newspaper, Users, Flame } from "lucide-react";
import type { AssetQuote, FeedItem } from "@/lib/types";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { TickerPill } from "@/components/ui/TickerPill";
import { Badge, QualityBadge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

const ICONS = { news: Newspaper, social: MessageSquare, filing: FileText, community: Users };
const TAG_LABEL: Partial<Record<FeedItem["tags"][number], string>> = { MACRO: "Macro", EARNINGS: "Resultados", REGULATORY: "Regulatorio", "M&A": "M&A", CRYPTO: "Cripto" };

function FeedCardImpl({ item, quotes, dense = false }: { item: FeedItem; quotes: Record<string, AssetQuote>; dense?: boolean }) {
  const [open, setOpen] = useState(false);
  const Icon = ICONS[item.sourceType];
  const sentColor = item.sentiment === "bullish" ? "bg-bull" : item.sentiment === "bearish" ? "bg-bear" : "bg-line-strong";
  const sentLabel = item.sentiment === "bullish" ? "Alcista" : item.sentiment === "bearish" ? "Bajista" : "Neutral";
  const external = !item.url.startsWith("demo://") && !item.url.startsWith("/");
  return (
    <article className={cn("group relative animate-fade-in border-b border-line/70 pl-4 pr-3 transition-colors hover:bg-elevated/40", dense ? "py-2.5" : "py-3")}>
      <span className={cn("absolute bottom-3 left-1.5 top-3 w-[3px] rounded-full", sentColor)} title={`Sentimiento: ${sentLabel} (${item.sentimentScore})`} aria-label={`Sentimiento ${sentLabel}`} />
      <div className="mb-1 flex items-center gap-1.5 text-[11px] text-dim">
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate font-medium text-muted">{item.source}</span>
        <span>·</span>
        <TimeAgo iso={item.publishedAt} className="rounded bg-canvas px-1 text-[10px]" />
        <span className="ml-auto flex shrink-0 items-center gap-1">
          {item.impact === "high" && (
            <Badge tone="warn">
              <Flame className="h-3 w-3" /> Alto impacto
            </Badge>
          )}
          {item.quality === "demo" && <QualityBadge quality="demo" />}
        </span>
      </div>
      <button onClick={() => setOpen((v) => !v)} className="block w-full text-left">
        <h3 className={cn("font-medium leading-snug text-fg", dense ? "text-[13px]" : "text-sm")}>{item.title}</h3>
      </button>
      {open && (
        <div className="mt-2 animate-fade-in space-y-2 text-xs text-muted">
          {item.summary && <p className="leading-relaxed">{item.summary}</p>}
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={item.sentiment === "bullish" ? "bull" : item.sentiment === "bearish" ? "bear" : "neutral"}>
              {sentLabel} {item.sentimentScore > 0 ? "+" : ""}
              {item.sentimentScore.toFixed(2)}
            </Badge>
            {item.tags
              .filter((t) => TAG_LABEL[t])
              .map((t) => (
                <Badge key={t}>{TAG_LABEL[t]}</Badge>
              ))}
            {item.author && <span className="text-dim">{item.author}</span>}
          </div>
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {item.tickers.map((t) => (
          <TickerPill key={t} symbol={t} quote={quotes[t]} />
        ))}
        <span className="ml-auto flex items-center gap-0.5 opacity-70 transition-opacity group-hover:opacity-100">
          <button onClick={() => setOpen((v) => !v)} className="btn btn-ghost h-6 px-1.5 text-[11px]" aria-expanded={open} aria-label="Expandir contexto">
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
          </button>
          {external ? (
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost h-6 px-1.5 text-[11px]" aria-label="Abrir fuente original">
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : item.url.startsWith("/") ? (
            <Link href={item.url} className="btn btn-ghost h-6 px-1.5 text-[11px]" aria-label="Ver perfil">
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </span>
      </div>
    </article>
  );
}

export const FeedCard = memo(FeedCardImpl);
