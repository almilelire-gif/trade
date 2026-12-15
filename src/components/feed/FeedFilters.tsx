"use client";
import { cn } from "@/lib/utils";
import { FEED_FILTERS, type FeedFilter } from "./feedFilters";
import { useT } from "@/components/providers/Session";

export function FeedFilters({
  value,
  onChange,
  counts,
  only,
  className,
}: {
  value: FeedFilter;
  onChange(f: FeedFilter): void;
  counts?: Partial<Record<FeedFilter, number>>;
  /** Subconjunto de pestañas a mostrar (p. ej. Todo | Importante | Mis favoritos). */
  only?: FeedFilter[];
  className?: string;
}) {
  const t = useT();
  const list = only ? FEED_FILTERS.filter((f) => only.includes(f.value)) : FEED_FILTERS;
  return (
    <div className={cn("flex gap-1.5 overflow-x-auto [scrollbar-width:none]", className)} role="tablist" aria-label="Filtrar noticias">
      {list.map((f) => (
        <button key={f.value} role="tab" aria-selected={value === f.value} onClick={() => onChange(f.value)} className={cn("chip", value === f.value && "chip-active")}>
          {t(`filter.${f.value}`)}
          {counts?.[f.value] != null && <span className="num text-[10px] text-dim">{counts[f.value]}</span>}
        </button>
      ))}
    </div>
  );
}
