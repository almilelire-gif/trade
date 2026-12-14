"use client";
import { useNow } from "@/hooks/useNow";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export function TimeAgo({ iso, className }: { iso: string; className?: string }) {
  const now = useNow();
  return (
    <time dateTime={iso} suppressHydrationWarning className={cn("num whitespace-nowrap", className)} title={new Date(iso).toLocaleString("es-ES")}>
      {now ? timeAgo(iso, now) : "—"}
    </time>
  );
}
