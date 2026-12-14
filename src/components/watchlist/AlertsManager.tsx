"use client";
import { useState } from "react";
import { Bell, BellOff, Trash2, Volume2, VolumeX } from "lucide-react";
import { useUser, type AlertKind } from "@/components/providers/UserState";
import { useMarket } from "@/hooks/queries";
import { ASSETS } from "@/lib/assets";
import { Change } from "@/components/ui/Price";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { SectionHeader } from "@/components/ui/PageHeader";
import { beep } from "./AlertsEngine";

const KIND_LABEL: Record<AlertKind, string> = {
  UP_PCT: "sube más de",
  DOWN_PCT: "baja más de",
  HIGH_IMPACT_NEWS: "tiene una noticia clave",
};

export function AlertsManager() {
  const { alerts, addAlert, removeAlert, toggleAlert, sound, setSound } = useUser();
  const { map } = useMarket();
  const [symbol, setSymbol] = useState("BTC");
  const [kind, setKind] = useState<AlertKind>("UP_PCT");
  const [threshold, setThreshold] = useState(3);

  return (
    <section className="panel">
      <SectionHeader
        icon={Bell}
        tone="amber"
        title="Mis alertas"
        subtitle="Te avisamos aquí mismo cuando se cumplan"
        right={
          <button
            onClick={() => {
              setSound(!sound);
              if (!sound) beep();
            }}
            className={cn("btn btn-ghost", sound && "text-blue-400")}
            aria-pressed={sound}
            title={sound ? "Silenciar avisos" : "Activar sonido en los avisos"}
          >
            {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />} {sound ? "Con sonido" : "Sin sonido"}
          </button>
        }
      />
      <div className="mx-5 mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-canvas/60 p-3 text-sm">
        <span className="text-muted">Avisar si</span>
        <select value={symbol} onChange={(e) => setSymbol(e.target.value)} className="input h-9 w-40 text-sm">
          {ASSETS.map((a) => (
            <option key={a.symbol} value={a.symbol}>
              {a.name} ({a.symbol})
            </option>
          ))}
        </select>
        <select value={kind} onChange={(e) => setKind(e.target.value as AlertKind)} className="input h-9 w-auto text-sm">
          <option value="UP_PCT">sube más de</option>
          <option value="DOWN_PCT">baja más de</option>
          <option value="HIGH_IMPACT_NEWS">tiene una noticia clave</option>
        </select>
        {kind !== "HIGH_IMPACT_NEWS" && (
          <label className="flex items-center gap-1">
            <input type="number" min={0.1} step={0.5} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="input num h-9 w-20 text-sm" />
            <span className="text-muted">% hoy</span>
          </label>
        )}
        <button onClick={() => addAlert({ symbol, kind, threshold: kind === "HIGH_IMPACT_NEWS" ? 0 : Math.abs(threshold) })} className="btn btn-primary">
          Crear alerta
        </button>
      </div>
      {alerts.length === 0 ? (
        <EmptyState icon={Bell} title="Sin alertas" body="Por ejemplo: “avísame si Bitcoin sube más de un 3% hoy”." />
      ) : (
        <ul className="px-3 pb-3">
          {alerts.map((a) => {
            const q = map[a.symbol];
            return (
              <li key={a.id} className={cn("flex items-center gap-3 rounded-xl px-2 py-2.5 text-sm", !a.active && "opacity-50")}>
                <AssetLogo symbol={a.symbol} size={28} />
                <span className="flex-1 text-muted">
                  <span className="font-medium text-fg">{q?.name ?? a.symbol}</span>{" "}
                  {KIND_LABEL[a.kind]} {a.kind !== "HIGH_IMPACT_NEWS" && <span className="num text-fg">{a.threshold}%</span>}
                </span>
                {q && <Change value={q.change1d} digits={1} className="w-14 text-right text-xs" />}
                <button onClick={() => toggleAlert(a.id)} className="btn btn-ghost h-8 w-8 px-0" aria-label={a.active ? "Pausar alerta" : "Activar alerta"}>
                  {a.active ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                </button>
                <button onClick={() => removeAlert(a.id)} className="btn btn-ghost h-8 w-8 px-0 hover:text-bear" aria-label="Eliminar alerta">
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
