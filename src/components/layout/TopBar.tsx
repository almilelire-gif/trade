"use client";
import Link from "next/link";
import { Search, Star } from "lucide-react";
import { useUI } from "@/components/providers/UIState";
import { useUser } from "@/components/providers/UserState";
import { Segmented } from "@/components/ui/Segmented";
import { Avatar } from "@/components/ui/Avatar";
import type { MarketFilter } from "@/lib/types";
import { TickerTape } from "./TickerTape";
import { LiveStatus } from "./LiveStatus";

export function TopBar() {
  const { setCommandOpen, marketFilter, setMarketFilter } = useUI();
  const { handle, hydrated } = useUser();
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-12 items-center gap-2 border-b border-line bg-canvas/95 px-2 backdrop-blur md:gap-3 md:px-3">
      <Link href="/" className="flex shrink-0 items-center gap-2 pl-1 pr-1 md:w-[180px]" aria-label="Pulse Terminal - inicio">
        <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden>
          <rect width="32" height="32" rx="7" fill="#11131A" stroke="#1E2230" />
          <path d="M5 18h5l3-8 5 14 3-9 2 3h4" fill="none" stroke="#3B82F6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="hidden text-sm font-semibold tracking-tight sm:inline">
          Pulse<span className="text-dim">/terminal</span>
        </span>
      </Link>

      <button
        onClick={() => setCommandOpen(true)}
        className="flex h-8 shrink-0 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-xs text-dim transition-colors hover:border-line-strong hover:text-muted md:w-56"
        aria-label="Buscar (Ctrl+K)"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="hidden md:inline">Buscar ticker, trader…</span>
        <kbd className="num ml-auto hidden rounded border border-line bg-canvas px-1.5 text-[10px] text-dim md:inline">⌘K</kbd>
      </button>

      <TickerTape />

      <Segmented<MarketFilter>
        className="hidden xl:inline-flex"
        size="xs"
        value={marketFilter}
        onChange={setMarketFilter}
        options={[
          { value: "all", label: "Todo" },
          { value: "stocks", label: "Acciones" },
          { value: "crypto", label: "Cripto" },
          { value: "macro", label: "Macro" },
        ]}
      />

      <LiveStatus />

      <Link href="/watchlist" className="btn btn-ghost hidden h-8 w-8 px-0 sm:inline-flex" title="Watchlist & alertas">
        <Star className="h-4 w-4" />
      </Link>
      {hydrated && (
        <Link href={`/trader/${handle}`} title={`Mi perfil (@${handle})`} className="shrink-0">
          <Avatar name={handle} color="#3B82F6" size={28} />
        </Link>
      )}
    </header>
  );
}
