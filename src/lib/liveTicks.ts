"use client";
// Almacén externo (useSyncExternalStore) con los ticks en vivo del Web Worker.
import { ASSETS } from "./assets";

export type LiveStatus = "idle" | "connecting" | "live" | "reconnecting" | "offline";

export interface LiveTick {
  price: number;
  change1d: number;
  volume: number;
  ts: number;
}

export interface LiveState {
  ticks: Record<string, LiveTick>; // por símbolo de la app (BTC, ETH…)
  status: LiveStatus;
  lastMessageAt: number;
}

const BINANCE_TO_APP = new Map(ASSETS.filter((a) => a.binance).map((a) => [a.binance!, a.symbol]));

let state: LiveState = { ticks: {}, status: "idle", lastMessageAt: 0 };
const listeners = new Set<() => void>();
let worker: Worker | null = null;

function emit() {
  for (const l of listeners) l();
}

export function subscribeLive(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getLiveState() {
  return state;
}

const SERVER_STATE: LiveState = { ticks: {}, status: "idle", lastMessageAt: 0 };
export function getServerLiveState() {
  return SERVER_STATE;
}

export function ensureLiveStream() {
  if (worker || typeof window === "undefined" || typeof Worker === "undefined") return;
  try {
    worker = new Worker(new URL("../workers/binance.worker.ts", import.meta.url), { type: "module" });
  } catch {
    state = { ...state, status: "offline" };
    emit();
    return;
  }
  worker.onmessage = (e: MessageEvent) => {
    const msg = e.data as { type: string; ticks?: Record<string, LiveTick>; status?: LiveStatus };
    if (msg.type === "ticks" && msg.ticks) {
      const next = { ...state.ticks };
      for (const [bin, t] of Object.entries(msg.ticks)) {
        const sym = BINANCE_TO_APP.get(bin);
        if (sym) next[sym] = t;
      }
      state = { ...state, ticks: next, lastMessageAt: Date.now() };
      emit();
    } else if (msg.type === "status" && msg.status) {
      state = { ...state, status: msg.status };
      emit();
    }
  };
  worker.postMessage({ type: "start", symbols: Array.from(BINANCE_TO_APP.keys()) });
}
