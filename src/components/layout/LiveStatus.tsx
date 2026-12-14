"use client";
import { useEffect, useRef, useState } from "react";
import { useFeed, useMarket } from "@/hooks/queries";
import { useNow } from "@/hooks/useNow";
import { cn } from "@/lib/utils";
import type { ProviderStatus } from "@/lib/types";

export function LiveStatus() {
  const market = useMarket();
  const feed = useFeed();
  const now = useNow();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const last = Math.max(market.dataUpdatedAt || 0, market.live.lastMessageAt || 0);
  const age = now && last ? Math.max(0, Math.floor((now - last) / 1000)) : null;
  const wsLive = market.live.status === "live";
  const state: "live" | "stale" | "down" | "loading" =
    market.isError && !market.data ? "down" : age == null ? "loading" : age < 30 ? "live" : age < 120 ? "stale" : "down";
  const dot = { live: "bg-bull", stale: "bg-warn", down: "bg-bear", loading: "bg-dim" }[state];
  const label = { live: "En vivo", stale: "Con retraso", down: "Sin conexión", loading: "Conectando" }[state];

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((v) => !v)} className="flex h-10 items-center gap-2 rounded-xl px-2.5 text-sm text-muted transition-colors hover:bg-surface hover:text-fg" aria-expanded={open} title="Estado de las fuentes de datos">
        <span className="relative flex h-2 w-2">
          {state === "live" && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-bull opacity-60" />}
          <span className={cn("relative inline-flex h-2 w-2 rounded-full", dot)} />
        </span>
        <span className="hidden font-medium md:inline">{label}</span>
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-50 w-80 animate-fade-in rounded-xl border border-line bg-elevated p-4 shadow-2xl shadow-black/60">
          <p className="text-sm font-semibold text-fg">¿De dónde salen los datos?</p>
          <p className="mb-3 text-xs text-dim">{age != null ? `Última actualización hace ${age}s` : "Conectando…"}</p>
          <Row label="Binance en tiempo real (cripto)" ok={wsLive} detail={market.live.status} />
          {(market.data?.sources ?? []).map((s) => (
            <SourceRow key={s.id} s={s} />
          ))}
          <div className="my-2 border-t border-line" />
          <p className="mb-1 text-[11px] text-dim">Noticias y social ({feed.data?.items.length ?? 0} ítems)</p>
          <div className="max-h-48 overflow-y-auto">
            {(feed.data?.sources ?? []).map((s) => (
              <SourceRow key={s.id} s={s} />
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-snug text-dim">
            Si una fuente no responde usamos el último dato conocido. Lo que no viene de una fuente real se marca como “Simulado” o “Ejemplo”.
          </p>
        </div>
      )}
    </div>
  );
}

function SourceRow({ s }: { s: ProviderStatus }) {
  return <Row label={s.label} ok={s.ok} detail={s.ok ? `${s.count} · ${s.quality}` : s.message} warn={s.quality === "demo" || s.quality === "simulated"} />;
}

function Row({ label, ok, detail, warn }: { label: string; ok: boolean; detail?: string; warn?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1 text-xs">
      <span className="flex min-w-0 items-center gap-2">
        <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", !ok ? "bg-bear" : warn ? "bg-warn" : "bg-bull")} />
        <span className="truncate text-fg">{label}</span>
      </span>
      <span className="num max-w-[50%] truncate text-[10px] text-dim" title={detail}>
        {detail}
      </span>
    </div>
  );
}
