"use client";
import { useState } from "react";
import { Bell, BellOff, Trash2, Volume2, VolumeX } from "lucide-react";
import { useUser, type AlertKind } from "@/components/providers/UserState";
import { useMarket } from "@/hooks/queries";
import { ASSETS } from "@/lib/assets";
import { Change } from "@/components/ui/Price";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";
import { beep } from "./AlertsEngine";

const KIND_LABEL: Record<AlertKind, string> = {
  UP_PCT: "sube más de",
  DOWN_PCT: "baja más de",
  HIGH_IMPACT_NEWS: "recibe una noticia de ALTO IMPACTO",
};

export function AlertsManager() {
  const { alerts, addAlert, removeAlert, toggleAlert, sound, setSound } = useUser();
  const { map } = useMarket();
  const [symbol, setSymbol] = useState("BTC");
  const [kind, setKind] = useState<AlertKind>("UP_PCT");
  const [threshold, setThreshold] = useState(3);

  return (
    <section className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <Bell className="h-3.5 w-3.5" /> Alertas
        </div>
        <button
          onClick={() => {
            setSound(!sound);
            if (!sound) beep();
          }}
          className={cn("btn h-7 px-2 text-[11px]", sound && "border-brand/40 text-[#60a5fa]")}
          aria-pressed={sound}
        >
          {sound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />} Sonido {sound ? "on" : "off"}
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-3 text-xs">
        <span className="text-muted">Avisar si</span>
        <select value={symbol} onChange={(e) => setSymbol(e.target.value)} className="input num h-8 w-28 text-xs">
          {ASSETS.map((a) => (
            <option key={a.symbol} value={a.symbol}>
              {a.symbol}
            </option>
          ))}
        </select>
        <select value={kind} onChange={(e) => setKind(e.target.value as AlertKind)} className="input h-8 w-auto text-xs">
          <option value="UP_PCT">sube más de</option>
          <option value="DOWN_PCT">baja más de</option>
          <option value="HIGH_IMPACT_NEWS">recibe noticia de ALTO IMPACTO</option>
        </select>
        {kind !== "HIGH_IMPACT_NEWS" && (
          <label className="flex items-center gap-1">
            <input type="number" min={0.1} step={0.5} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="input num h-8 w-20 text-xs" />
            <span className="text-muted">% hoy</span>
          </label>
        )}
        <button onClick={() => addAlert({ symbol, kind, threshold: kind === "HIGH_IMPACT_NEWS" ? 0 : Math.abs(threshold) })} className="btn btn-primary h-8">
          Crear alerta
        </button>
      </div>
      {alerts.length === 0 ? (
        <EmptyState icon={Bell} title="Sin alertas" body="Crea reglas simples y recibirás una notificación dentro de la app cuando se cumplan." />
      ) : (
        <ul>
          {alerts.map((a) => {
            const q = map[a.symbol];
            return (
              <li key={a.id} className={cn("flex items-center gap-3 border-b border-line/60 px-3 py-2.5 text-xs", !a.active && "opacity-50")}>
                <span className="num w-14 font-semibold">{a.symbol}</span>
                <span className="flex-1 text-muted">
                  {KIND_LABEL[a.kind]} {a.kind !== "HIGH_IMPACT_NEWS" && <span className="num text-fg">{a.threshold}%</span>}
                </span>
                {q && <Change value={q.change1d} className="w-16 text-right" />}
                <button onClick={() => toggleAlert(a.id)} className="btn btn-ghost h-7 w-7 px-0" aria-label={a.active ? "Pausar alerta" : "Activar alerta"}>
                  {a.active ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                </button>
                <button onClick={() => removeAlert(a.id)} className="btn btn-ghost h-7 w-7 px-0 hover:text-bear" aria-label="Eliminar alerta">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
