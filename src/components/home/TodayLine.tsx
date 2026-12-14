"use client";
import { useNow } from "@/hooks/useNow";

/** "Lunes, 14 de diciembre de 2026 · Mercados de EE. UU. abiertos" (hora de Nueva York). */
export function TodayLine() {
  const now = useNow();
  if (!now) return <p className="h-5 text-[13px] text-dim" />;
  const d = new Date(now);
  const date = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
  const ny = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(d);
  const get = (t: string) => ny.find((p) => p.type === t)?.value ?? "";
  const mins = Number(get("hour")) * 60 + Number(get("minute"));
  const open = !["Sat", "Sun"].includes(get("weekday")) && mins >= 570 && mins < 960;
  return (
    <p className="text-[13px] text-dim">
      {date.charAt(0).toUpperCase() + date.slice(1)} · Mercados de EE. UU. {open ? "abiertos" : "cerrados"}
    </p>
  );
}
