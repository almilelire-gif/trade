"use client";
// Gráfico de precio compacto (SVG) con crosshair y tooltip.
import { useEffect, useMemo, useRef, useState } from "react";
import { formatPrice, formatPct } from "@/lib/format";

export function PriceChart({ data, height = 160, decimals, label }: { data: number[]; height?: number; decimals?: number; label: (i: number, n: number) => string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [hi, setHi] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const geo = useMemo(() => {
    if (!w || data.length < 2) return null;
    const pad = { t: 8, b: 8, r: 52 };
    const min = Math.min(...data);
    const max = Math.max(...data);
    const span = max - min || max * 0.01 || 1;
    const x = (i: number) => (i / (data.length - 1)) * (w - pad.r);
    const y = (v: number) => pad.t + (1 - (v - min) / span) * (height - pad.t - pad.b);
    const pts = data.map((v, i) => [x(i), y(v)] as const);
    const line = pts.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)},${b.toFixed(1)}`).join("");
    return { pts, line, min, max, y, pad, area: `${line}L${pts[pts.length - 1][0]},${height}L0,${height}Z` };
  }, [w, data, height]);
  const up = data[data.length - 1] >= data[0];
  const color = up ? "#089981" : "#F23645";
  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {geo && (
        <svg
          width={w}
          height={height}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const i = Math.round(((e.clientX - r.left) / (w - geo.pad.r)) * (data.length - 1));
            setHi(Math.max(0, Math.min(data.length - 1, i)));
          }}
          onMouseLeave={() => setHi(null)}
          role="img"
          aria-label={`Gráfico de precio: ${formatPct((data[data.length - 1] / data[0] - 1) * 100)} en el periodo`}
        >
          <defs>
            <linearGradient id="pc-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.2" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {[geo.max, (geo.max + geo.min) / 2, geo.min].map((v, i) => (
            <g key={i}>
              <line x1={0} x2={w - geo.pad.r} y1={geo.y(v)} y2={geo.y(v)} stroke="#222733" strokeDasharray="3 3" />
              <text x={w - geo.pad.r + 6} y={geo.y(v) + 3} className="num fill-dim text-[10px]">
                {formatPrice(v, decimals)}
              </text>
            </g>
          ))}
          <path d={geo.area} fill="url(#pc-fill)" />
          <path d={geo.line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
          {hi != null && (
            <g>
              <line x1={geo.pts[hi][0]} x2={geo.pts[hi][0]} y1={0} y2={height} stroke="#6E7583" strokeDasharray="2 3" />
              <circle cx={geo.pts[hi][0]} cy={geo.pts[hi][1]} r={4} fill={color} stroke="#161A22" strokeWidth={2} />
            </g>
          )}
        </svg>
      )}
      {geo && hi != null && (
        <div className="pointer-events-none absolute -top-1 rounded border border-line-strong bg-elevated px-2 py-0.5 text-[11px] shadow-lg" style={{ left: Math.min(w - 150, Math.max(0, geo.pts[hi][0] - 70)) }}>
          <span className="text-dim">{label(hi, data.length)} · </span>
          <span className="num text-fg">{formatPrice(data[hi], decimals)}</span>
        </div>
      )}
    </div>
  );
}
