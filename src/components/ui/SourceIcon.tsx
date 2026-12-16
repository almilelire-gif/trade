"use client";
// Icono real de la fuente de una noticia (favicon de Reuters, CNBC, CoinDesk, Reddit, SEC…).
import { useState } from "react";
import { MessagesSquare, Newspaper } from "lucide-react";
import type { FeedItem } from "@/lib/types";
import { faviconUrl } from "@/lib/logos";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";

const failed = new Set<string>();
// Favicons que ya cargaron: al volver a montarse se muestran al instante (sin parpadeo).
const loadedOnce = new Set<string>();

function domainOf(item: Pick<FeedItem, "url" | "source">) {
  try {
    if (/^https?:\/\//.test(item.url)) return new URL(item.url).hostname.replace(/^www\./, "");
  } catch {
    /* url inválida */
  }
  return null;
}

/** Nombre limpio de la fuente para mostrar ("Demo · r/stocks" → "r/stocks"). */
export function sourceName(item: Pick<FeedItem, "source">) {
  return item.source.replace(/^Demo · /, "");
}

export function SourceIcon({ item, size = 20, className }: { item: Pick<FeedItem, "url" | "source" | "sourceType" | "author">; size?: number; className?: string }) {
  const domain = domainOf(item);
  const src = domain ? faviconUrl(domain, 64) : null;
  const [, force] = useState(0);
  const [instant] = useState(() => !!src && loadedOnce.has(src));
  const [loaded, setLoaded] = useState(instant);
  if (item.sourceType === "community") {
    return <Avatar name={item.author ?? item.source} size={size} className={className} />;
  }
  const Fallback = item.sourceType === "social" ? MessagesSquare : Newspaper;
  return (
    <span className={cn("relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded bg-hover text-muted", className)} style={{ width: size, height: size }} aria-hidden>
      <Fallback style={{ width: size * 0.6, height: size * 0.6 }} strokeWidth={1.8} />
      {src && !failed.has(src) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => {
            loadedOnce.add(src);
            setLoaded(true);
          }}
          onError={() => {
            failed.add(src);
            force((n) => n + 1);
          }}
          className={cn("absolute inset-0 h-full w-full bg-white object-cover", !instant && "transition-opacity", loaded ? "opacity-100" : "opacity-0")}
        />
      )}
    </span>
  );
}
