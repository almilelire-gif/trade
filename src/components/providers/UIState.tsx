"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { TradeSide } from "@/lib/types";

export interface NewTradePreset {
  symbol?: string;
  side?: TradeSide;
}

interface Ctx {
  drawerSymbol: string | null;
  openAsset(symbol: string): void;
  closeAsset(): void;
  commandOpen: boolean;
  setCommandOpen(v: boolean): void;
  newTrade: NewTradePreset | null;
  openNewTrade(p?: NewTradePreset): void;
  closeNewTrade(): void;
}

const UICtx = createContext<Ctx | null>(null);

export function UIStateProvider({ children }: { children: React.ReactNode }) {
  const [drawerSymbol, setDrawer] = useState<string | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [newTrade, setNewTrade] = useState<NewTradePreset | null>(null);

  // Atajos globales: Cmd/Ctrl+K (búsqueda), Esc (cerrar).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCommandOpen(false);
        setNewTrade(null);
        setDrawer(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      drawerSymbol,
      openAsset: (s) => setDrawer(s),
      closeAsset: () => setDrawer(null),
      commandOpen,
      setCommandOpen,
      newTrade,
      openNewTrade: (p) => setNewTrade(p ?? {}),
      closeNewTrade: () => setNewTrade(null),
    }),
    [drawerSymbol, commandOpen, newTrade],
  );
  return <UICtx.Provider value={value}>{children}</UICtx.Provider>;
}

export function useUI() {
  const ctx = useContext(UICtx);
  if (!ctx) throw new Error("useUI fuera de UIStateProvider");
  return ctx;
}
