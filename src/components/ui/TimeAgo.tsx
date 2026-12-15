"use client";
import { useNow } from "@/hooks/useNow";
import { useT } from "@/components/providers/Session";
import { LOCALE, relTime } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function TimeAgo({ iso, className }: { iso: string; className?: string }) {
  const now = useNow();
  const t = useT();
  return (
    <time dateTime={iso} suppressHydrationWarning className={cn("whitespace-nowrap", className)} title={new Date(iso).toLocaleString(LOCALE[t.lang])}>
      {now ? relTime(t, iso, now) : "—"}
    </time>
  );
}
