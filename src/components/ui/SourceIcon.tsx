"use client";
// Icono real de la fuente de una noticia (favicon de Reuters, CNBC, CoinDesk, Reddit, SEC…).
import { useState } from "react";
import { MessagesSquare, Newspaper } from "lucide-react";
import type { FeedItem } from "@/lib/types";
import { faviconUrl } from "@/lib/logos";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";

const failed = new Set<string>();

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
  const [, force] = useState(0);
  const [loaded, setLoaded] = useState(false);
  if (item.sourceType === "community") {
    return <Avatar name={item.author ?? item.source} color="#3B82F6" size={size} className={className} />;
  }
  const domain = domainOf(item);
  const src = domain ? faviconUrl(domain, 64) : null;
  const Fallback = item.sourceType === "social" ? MessagesSquare : Newspaper;
  return (
    <span className={cn("relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-elevated text-muted", className)} style={{ width: size, height: size }} aria-hidden>
      <Fallback style={{ width: size * 0.6, height: size * 0.6 }} />
      {src && !failed.has(src) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => {
            failed.add(src);
            force((n) => n + 1);
          }}
          className={cn("absolute inset-0 h-full w-full bg-white object-contain p-[2px] transition-opacity", loaded ? "opacity-100" : "opacity-0")}
        />
      )}
    </span>
  );
}
