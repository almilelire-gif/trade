"use client";
// Curva de rendimiento (base 100) con crosshair + tooltip al pasar el ratón.
import { useEffect, useMemo, useRef, useState } from "react";
import type { EquityPoint } from "@/lib/types";
import { formatDate, formatPct } from "@/lib/format";

export function EquityCurve({ points, height = 200 }: { points: EquityPoint[]; height?: number }) {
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
    if (!w || points.length < 2) return null;
    const pad = { l: 40, r: 8, t: 10, b: 20 };
    const t0 = new Date(points[0].t).getTime();
    const t1 = new Date(points[points.length - 1].t).getTime() || t0 + 1;
    const vals = points.map((p) => p.v);
    const min = Math.min(100, ...vals);
    const max = Math.max(100, ...vals);
    const span = max - min || 1;
    const x = (t: string) => pad.l + ((new Date(t).getTime() - t0) / (t1 - t0 || 1)) * (w - pad.l - pad.r);
    const y = (v: number) => pad.t + (1 - (v - (min - span * 0.08)) / (span * 1.16)) * (height - pad.t - pad.b);
    const xy = points.map((p) => [x(p.t), y(p.v)] as const);
    const line = xy.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)},${b.toFixed(1)}`).join("");
    const ticks = [min, (min + max) / 2, max];
    return { pad, xy, line, y, ticks, area: `${line}L${xy[xy.length - 1][0]},${height - pad.b}L${xy[0][0]},${height - pad.b}Z` };
  }, [w, points, height]);

  const last = points[points.length - 1]?.v ?? 100;
  const color = last >= 100 ? "#089981" : "#F23645";

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {geo && (
        <svg
          width={w}
          height={height}
          className="overflow-visible"
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const mx = e.clientX - r.left;
            let best = 0;
            geo.xy.forEach(([px], i) => {
              if (Math.abs(px - mx) < Math.abs(geo.xy[best][0] - mx)) best = i;
            });
            setHi(best);
          }}
          onMouseLeave={() => setHi(null)}
          role="img"
          aria-label={`Curva de rendimiento: ${formatPct(last - 100)} acumulado`}
        >
          <defs>
            <linearGradient id="eq-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {geo.ticks.map((v, i) => (
            <g key={i}>
              <line x1={geo.pad.l} x2={w - geo.pad.r} y1={geo.y(v)} y2={geo.y(v)} stroke="#222733" strokeDasharray={Math.abs(v - 100) < 0.01 ? "0" : "3 3"} />
              <text x={geo.pad.l - 6} y={geo.y(v) + 3} textAnchor="end" className="num fill-dim text-[10px]">
                {v.toFixed(1)}
              </text>
            </g>
          ))}
          <line x1={geo.pad.l} x2={w - geo.pad.r} y1={geo.y(100)} y2={geo.y(100)} stroke="#2C3240" />
          <path d={geo.area} fill="url(#eq-fill)" />
          <path d={geo.line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
          {hi != null && (
            <g>
              <line x1={geo.xy[hi][0]} x2={geo.xy[hi][0]} y1={geo.pad.t} y2={height - geo.pad.b} stroke="#6E7583" strokeDasharray="2 3" />
              <circle cx={geo.xy[hi][0]} cy={geo.xy[hi][1]} r={4} fill={color} stroke="#161A22" strokeWidth={2} />
            </g>
          )}
          <text x={geo.pad.l} y={height - 4} className="num fill-dim text-[10px]">
            {formatDate(points[0].t)}
          </text>
          <text x={w - geo.pad.r} y={height - 4} textAnchor="end" className="num fill-dim text-[10px]">
            Hoy
          </text>
        </svg>
      )}
      {geo && hi != null && (
        <div
          className="pointer-events-none absolute top-0 rounded-md border border-line-strong bg-elevated px-2 py-1 text-[11px] shadow-xl"
          style={{ left: Math.min(w - 120, Math.max(0, geo.xy[hi][0] - 60)) }}
        >
          <span className="text-dim">{formatDate(points[hi].t)} · </span>
          <span className="num text-fg">{points[hi].v.toFixed(2)}</span>{" "}
          <span className={`num ${points[hi].v >= 100 ? "text-bull" : "text-bear"}`}>{formatPct(points[hi].v - 100)}</span>
        </div>
      )}
    </div>
  );
}
