"use client";
import { cn } from "@/lib/utils";
import { FEED_FILTERS, type FeedFilter } from "./feedFilters";

export function FeedFilters({ value, onChange, counts, className }: { value: FeedFilter; onChange(f: FeedFilter): void; counts?: Partial<Record<FeedFilter, number>>; className?: string }) {
  return (
    <div className={cn("flex gap-1.5 overflow-x-auto [scrollbar-width:none]", className)} role="tablist" aria-label="Filtros del feed">
      {FEED_FILTERS.map((f) => (
        <button key={f.value} role="tab" aria-selected={value === f.value} onClick={() => onChange(f.value)} className={cn("chip", value === f.value && "chip-active")}>
          {f.label}
          {counts?.[f.value] != null && <span className="num text-[10px] text-dim">{counts[f.value]}</span>}
        </button>
      ))}
    </div>
  );
}
