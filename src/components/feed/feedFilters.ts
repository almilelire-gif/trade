import type { FeedItem } from "@/lib/types";

export type FeedFilter = "all" | "high" | "stocks" | "crypto" | "macro" | "social" | "watchlist";

export const FEED_FILTERS: { value: FeedFilter; label: string }[] = [
  { value: "all", label: "Todo" },
  { value: "high", label: "Alto Impacto 🔥" },
  { value: "stocks", label: "Acciones" },
  { value: "crypto", label: "Cripto" },
  { value: "macro", label: "Macro" },
  { value: "social", label: "Social/Reddit/X" },
  { value: "watchlist", label: "Mis Watchlists" },
];

export function applyFeedFilter(items: FeedItem[], f: FeedFilter, watchlist: string[], search = ""): FeedItem[] {
  const term = search.trim().toLowerCase().replace(/^\$/, "");
  return items.filter((it) => {
    if (term && !it.title.toLowerCase().includes(term) && !it.tickers.some((t) => t.toLowerCase() === term) && !it.source.toLowerCase().includes(term)) return false;
    switch (f) {
      case "all":
        return true;
      case "high":
        return it.impact === "high";
      case "stocks":
        return it.category === "stocks";
      case "crypto":
        return it.category === "crypto";
      case "macro":
        return it.category === "macro" || it.tags.includes("MACRO");
      case "social":
        return it.sourceType === "social" || it.sourceType === "community";
      case "watchlist":
        return it.tickers.some((t) => watchlist.includes(t));
    }
  });
}
