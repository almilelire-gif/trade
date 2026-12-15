"use client";
// Estado personal persistido en localStorage: watchlist, alertas y cartera virtual
// (paper trading). La identidad y los seguidos vienen de la sesión (servidor).
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { TradeSide } from "@/lib/types";
import { useSession } from "./Session";

export type AlertKind = "UP_PCT" | "DOWN_PCT" | "HIGH_IMPACT_NEWS";

export interface AlertRule {
  id: string;
  symbol: string;
  kind: AlertKind;
  threshold: number;
  createdAt: string;
  active: boolean;
}

export interface PaperPosition {
  id: string;
  symbol: string;
  side: TradeSide;
  entryPrice: number;
  notional: number; // USD virtuales
  openedAt: string;
  copiedFrom?: string;
  closedAt?: string;
  exitPrice?: number;
}

interface Persisted {
  watchlist: string[];
  alerts: AlertRule[];
  paper: PaperPosition[];
  sound: boolean;
  fired: Record<string, number>;
  liked: string[];
}

const KEY = "pulse:user:v1";
const DEFAULTS: Persisted = {
  watchlist: ["NVDA", "BTC", "AAPL", "ETH", "TSLA", "GOLD"],
  alerts: [],
  paper: [],
  sound: false,
  fired: {},
  liked: [],
};

interface Ctx extends Persisted {
  hydrated: boolean;
  /** Usuario con sesión iniciada ("" si no hay sesión). */
  handle: string;
  following: string[];
  toggleWatch(symbol: string): void;
  isWatched(symbol: string): boolean;
  addAlert(a: Omit<AlertRule, "id" | "createdAt" | "active">): void;
  removeAlert(id: string): void;
  toggleAlert(id: string): void;
  markFired(key: string): void;
  toggleFollow(username: string): void;
  isFollowing(username: string): boolean;
  openPaper(p: Omit<PaperPosition, "id" | "openedAt">): void;
  closePaper(id: string, exitPrice: number): void;
  setSound(v: boolean): void;
  setLiked(tradeId: string, liked: boolean): void;
  isLiked(tradeId: string): boolean;
}

const UserCtx = createContext<Ctx | null>(null);

const uid = () => Math.random().toString(36).slice(2, 10);

export function UserStateProvider({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const [s, setS] = useState<Persisted>(DEFAULTS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let loaded = DEFAULTS;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) loaded = { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Persisted>) };
    } catch {
      /* almacenamiento corrupto: se usan valores por defecto */
    }
    setS(loaded);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* cuota excedida */
    }
  }, [s, hydrated]);

  const update = useCallback((fn: (p: Persisted) => Persisted) => setS(fn), []);

  const value = useMemo<Ctx>(
    () => ({
      ...s,
      hydrated,
      handle: session.me?.username ?? "",
      following: session.me?.followingList ?? [],
      toggleWatch: (sym) =>
        update((p) => ({ ...p, watchlist: p.watchlist.includes(sym) ? p.watchlist.filter((x) => x !== sym) : [...p.watchlist, sym] })),
      isWatched: (sym) => s.watchlist.includes(sym),
      addAlert: (a) => update((p) => ({ ...p, alerts: [{ ...a, id: uid(), createdAt: new Date().toISOString(), active: true }, ...p.alerts] })),
      removeAlert: (id) => update((p) => ({ ...p, alerts: p.alerts.filter((a) => a.id !== id) })),
      toggleAlert: (id) => update((p) => ({ ...p, alerts: p.alerts.map((a) => (a.id === id ? { ...a, active: !a.active } : a)) })),
      markFired: (key) =>
        update((p) => {
          const cutoff = Date.now() - 3 * 86_400_000;
          const fired = Object.fromEntries(Object.entries(p.fired).filter(([, t]) => t > cutoff));
          return { ...p, fired: { ...fired, [key]: Date.now() } };
        }),
      toggleFollow: (u) => {
        if (session.requireAuth()) void session.follow(u, !session.isFollowing(u)).catch(() => undefined);
      },
      isFollowing: (u) => session.isFollowing(u),
      openPaper: (pos) => update((p) => ({ ...p, paper: [{ ...pos, id: uid(), openedAt: new Date().toISOString() }, ...p.paper] })),
      closePaper: (id, exitPrice) =>
        update((p) => ({ ...p, paper: p.paper.map((x) => (x.id === id ? { ...x, closedAt: new Date().toISOString(), exitPrice } : x)) })),
      setSound: (v) => update((p) => ({ ...p, sound: v })),
      setLiked: (id, liked) =>
        update((p) => ({ ...p, liked: liked ? Array.from(new Set([id, ...p.liked])).slice(0, 500) : p.liked.filter((x) => x !== id) })),
      isLiked: (id) => s.liked.includes(id),
    }),
    [s, hydrated, update, session],
  );

  return <UserCtx.Provider value={value}>{children}</UserCtx.Provider>;
}

export function useUser() {
  const ctx = useContext(UserCtx);
  if (!ctx) throw new Error("useUser fuera de UserStateProvider");
  return ctx;
}
