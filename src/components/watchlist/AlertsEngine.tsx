"use client";
// Evalúa las reglas de alerta en cada actualización de mercado/feed y lanza una
// notificación visual dentro de la app (con sonido opcional desactivable).
import { useEffect, useRef } from "react";
import { useFeed, useMarket } from "@/hooks/queries";
import { useUser } from "@/components/providers/UserState";
import { useSession } from "@/components/providers/Session";
import { useToast } from "@/components/providers/Toaster";
import { useUI } from "@/components/providers/UIState";
import { formatPct } from "@/lib/format";

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(880, ctx.currentTime);
    o.frequency.setValueAtTime(1320, ctx.currentTime + 0.09);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.32);
    setTimeout(() => ctx.close(), 500);
  } catch {
    /* audio no disponible */
  }
}

export function AlertsEngine() {
  const { map } = useMarket();
  const { data: feed } = useFeed();
  const { alerts, fired, markFired, sound, hydrated } = useUser();
  const newsAlerts = useSession().settings.newsAlerts;
  const { toast } = useToast();
  const { openAsset } = useUI();
  const firedRef = useRef(fired);
  firedRef.current = fired;

  useEffect(() => {
    if (!hydrated) return;
    const day = new Date().toISOString().slice(0, 10);
    for (const a of alerts) {
      if (!a.active) continue;
      const q = map[a.symbol];
      if ((a.kind === "UP_PCT" || a.kind === "DOWN_PCT") && q) {
        const hit = a.kind === "UP_PCT" ? q.change1d >= a.threshold : q.change1d <= -a.threshold;
        const key = `${a.id}:${day}`;
        if (hit && !firedRef.current[key]) {
          firedRef.current = { ...firedRef.current, [key]: Date.now() };
          markFired(key);
          toast({ tone: "alert", title: `🔔 ${a.symbol} ${a.kind === "UP_PCT" ? "sube" : "baja"} ${formatPct(q.change1d)}`, body: `Tu alerta: ${a.kind === "UP_PCT" ? "+" : "−"}${a.threshold}% en el día`, onClick: () => openAsset(a.symbol) });
          if (sound) beep();
        }
      }
      if (a.kind === "HIGH_IMPACT_NEWS" && feed && newsAlerts) {
        const item = feed.items.find((i) => i.impact === "high" && i.tickers.includes(a.symbol) && i.publishedAt > a.createdAt);
        const key = item ? `${a.id}:${item.id}` : "";
        if (item && !firedRef.current[key]) {
          firedRef.current = { ...firedRef.current, [key]: Date.now() };
          markFired(key);
          toast({ tone: "alert", title: `Noticia clave sobre ${a.symbol}`, body: item.title, onClick: () => openAsset(a.symbol) });
          if (sound) beep();
        }
      }
    }
  }, [map, feed, alerts, hydrated, sound, markFired, toast, openAsset, newsAlerts]);

  return null;
}

export { beep };
