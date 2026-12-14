"use client";
// Distribución actual de cartera (donut). Colores categóricos en orden fijo,
// leyenda siempre visible (la identidad nunca depende solo del color).
import { useState } from "react";
import type { TraderStats } from "@/lib/types";
import { CATEGORICAL } from "@/lib/colors";
import { useUI } from "@/components/providers/UIState";

export function PortfolioChart({ allocation }: { allocation: TraderStats["allocation"] }) {
  const [hi, setHi] = useState<number | null>(null);
  const { openAsset } = useUI();
  const top = allocation.slice(0, 7);
  const rest = allocation.slice(7).reduce((s, a) => s + a.pct, 0);
  const invested = allocation.reduce((s, a) => s + a.pct, 0);
  const cash = Math.max(0, 100 - invested);
  const slices = [
    ...top.map((a, i) => ({ label: a.symbol, pct: a.pct, side: a.side as string, color: CATEGORICAL[i] })),
    ...(rest > 0 ? [{ label: "Otros", pct: rest, side: "", color: "#64748B" }] : []),
    ...(cash > 0 ? [{ label: "Liquidez", pct: cash, side: "", color: "#262B3A" }] : []),
  ];
  const total = slices.reduce((s, x) => s + x.pct, 0) || 1;
  const R = 54;
  const C = 2 * Math.PI * R;
  let acc = 0;

  if (!allocation.length)
    return <p className="py-10 text-center text-xs text-dim">Sin posiciones abiertas ahora mismo.</p>;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0 -rotate-90" role="img" aria-label="Distribución de cartera">
        {slices.map((s, i) => {
          const len = (s.pct / total) * C;
          const gap = slices.length > 1 ? 2 : 0;
          const el = (
            <circle
              key={s.label}
              cx="70"
              cy="70"
              r={R}
              fill="none"
              stroke={s.color}
              strokeWidth={hi === i ? 20 : 16}
              strokeDasharray={`${Math.max(0, len - gap)} ${C}`}
              strokeDashoffset={-acc}
              className="cursor-pointer transition-[stroke-width] duration-150"
              onMouseEnter={() => setHi(i)}
              onMouseLeave={() => setHi(null)}
            />
          );
          acc += len;
          return el;
        })}
        <g className="rotate-90" style={{ transformOrigin: "70px 70px" }}>
          <text x="70" y="66" textAnchor="middle" className="num fill-fg text-[15px] font-semibold">
            {hi != null ? `${slices[hi].pct.toFixed(1)}%` : `${invested.toFixed(0)}%`}
          </text>
          <text x="70" y="82" textAnchor="middle" className="fill-dim text-[9px]">
            {hi != null ? slices[hi].label : "invertido"}
          </text>
        </g>
      </svg>
      <ul className="grid w-full grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        {slices.map((s, i) => (
          <li key={s.label} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} className={`flex items-center gap-2 rounded px-1 ${hi === i ? "bg-elevated" : ""}`}>
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: s.color }} />
            {s.side ? (
              <button className="num font-medium text-fg hover:underline" onClick={() => openAsset(s.label)}>
                {s.label}
              </button>
            ) : (
              <span className="text-muted">{s.label}</span>
            )}
            {s.side && <span className={`text-[10px] ${s.side === "BUY" ? "text-bull" : "text-bear"}`}>{s.side === "BUY" ? "Largo" : "Corto"}</span>}
            <span className="num ml-auto text-muted">{s.pct.toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
