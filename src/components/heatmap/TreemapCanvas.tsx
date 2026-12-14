"use client";
// Mapa de calor tipo treemap proporcional (d3-hierarchy + HTML absoluto):
// control total de diseño, tooltips, clics y drill-down por sector.
import { useEffect, useMemo, useRef, useState } from "react";
import { hierarchy, treemap, treemapSquarify, type HierarchyRectangularNode } from "d3-hierarchy";
import type { AssetQuote, MarketFilter, SectorId } from "@/lib/types";
import { ASSET_MAP, SECTORS, SECTOR_ORDER, matchesFilter } from "@/lib/assets";
import { formatPct, formatPrice } from "@/lib/format";
import { useUI } from "@/components/providers/UIState";
import { AssetTooltip } from "./AssetTooltip";
import { colorFor, metricLabel, metricValue, type ColorMetric, type SizeMetric, type SizeScale } from "./heatmapConfig";

interface Leaf {
  q: AssetQuote;
  value: number;
}
interface Group {
  sector: SectorId;
  children: Leaf[];
}
type Datum = Leaf | Group | { children: Group[] };

function rawSize(q: AssetQuote, size: SizeMetric) {
  const def = ASSET_MAP[q.symbol];
  if (size === "volume") return Math.max(q.volume, (def?.marketCap ?? q.marketCap) * 0.003);
  return q.marketCap || def?.marketCap || 1;
}

export function TreemapCanvas({
  quotes,
  color,
  size,
  scale,
  filter,
  zoom,
  onZoom,
  news,
}: {
  quotes: AssetQuote[];
  color: ColorMetric;
  size: SizeMetric;
  scale: SizeScale;
  filter: MarketFilter;
  zoom: SectorId | null;
  onZoom(s: SectorId | null): void;
  news: Record<string, number>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState<{ q: AssetQuote; x: number; y: number } | null>(null);
  const { openAsset, drawerSymbol } = useUI();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setDims({ w: Math.floor(e.contentRect.width), h: Math.floor(e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const maxNews = useMemo(() => Math.max(0, ...Object.values(news)), [news]);

  const layout = useMemo(() => {
    if (!dims.w || !dims.h || !quotes.length) return null;
    const sectors = SECTOR_ORDER.filter((s) => (zoom ? s === zoom : matchesFilter({ sector: s }, filter)));
    const groups: Group[] = sectors
      .map((sector) => {
        const items = quotes.filter((q) => q.sector === sector);
        const total = items.reduce((s, q) => s + rawSize(q, size), 0) || 1;
        // "Equilibrado": peso del sector ∝ total^0.35 e intra-sector ∝ tamaño^0.8,
        // para que DeFi o Macro sigan siendo legibles junto a las megacaps.
        const sectorWeight = scale === "linear" ? total : Math.pow(total, 0.35);
        const pow = scale === "linear" ? 1 : 0.8;
        const innerTotal = items.reduce((s, q) => s + Math.pow(rawSize(q, size), pow), 0) || 1;
        return {
          sector,
          children: items.map((q) => ({ q, value: (Math.pow(rawSize(q, size), pow) / innerTotal) * sectorWeight })),
        };
      })
      .filter((g) => g.children.length);
    const root = hierarchy<Datum>({ children: groups }, (d) => ("children" in d ? (d.children as Datum[]) : undefined))
      .sum((d) => ("value" in d ? d.value : 0))
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    treemap<Datum>()
      .tile(treemapSquarify.ratio(1.2))
      .size([dims.w, dims.h])
      .paddingOuter(1)
      .paddingTop((d) => (d.depth === 1 ? 18 : 0))
      .paddingInner((d) => (d.depth === 0 ? 3 : 1.5))
      .round(true)(root);
    return root as HierarchyRectangularNode<Datum>;
  }, [dims, quotes, size, scale, filter, zoom]);

  return (
    <div ref={ref} className="relative h-full w-full overflow-hidden" onMouseLeave={() => setHover(null)}>
      {!layout && <div className="absolute inset-0 animate-pulse rounded bg-elevated/40" />}
      {layout?.children?.map((g) => {
        const group = g.data as Group;
        const leaves = g.children ?? [];
        const capSum = leaves.reduce((s, l) => s + (l.data as Leaf).q.marketCap, 0) || 1;
        const avg = leaves.reduce((s, l) => s + metricValue((l.data as Leaf).q, color, news) * ((l.data as Leaf).q.marketCap / capSum), 0);
        const w = g.x1 - g.x0;
        return (
          <div key={group.sector}>
            <button
              onClick={() => onZoom(zoom ? null : group.sector)}
              className="absolute flex items-center gap-1.5 overflow-hidden whitespace-nowrap px-1 text-left text-[10px] font-semibold uppercase tracking-wider text-muted hover:text-fg"
              style={{ left: g.x0, top: g.y0, width: w, height: 18 }}
              title={zoom ? "Volver a todos los sectores" : `Ampliar ${SECTORS[group.sector].label}`}
            >
              <span className="truncate">{w > 120 ? SECTORS[group.sector].label : SECTORS[group.sector].short}</span>
              {w > 90 && color !== "news" && color !== "rvol" && <span className={`num normal-case ${avg >= 0 ? "text-bull" : "text-bear"}`}>{formatPct(avg, 2)}</span>}
            </button>
            {leaves.map((leaf) => {
              const { q } = leaf.data as Leaf;
              const lw = leaf.x1 - leaf.x0;
              const lh = leaf.y1 - leaf.y0;
              const area = lw * lh;
              const fs = Math.max(10, Math.min(24, Math.sqrt(area) / 5.5));
              const showSym = lw > 30 && lh > 18;
              const showVal = lw > 44 && lh > 34;
              const showPrice = lw > 90 && lh > 70;
              const v = metricValue(q, color, news);
              const selected = drawerSymbol === q.symbol;
              return (
                <button
                  key={q.symbol}
                  aria-label={`${q.name} ${metricLabel(v, color)}`}
                  onClick={() => openAsset(q.symbol)}
                  onMouseMove={(e) => setHover({ q, x: e.clientX, y: e.clientY })}
                  onFocus={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    setHover({ q, x: r.right, y: r.top });
                  }}
                  onBlur={() => setHover(null)}
                  className={`absolute flex flex-col items-center justify-center overflow-hidden rounded-[3px] text-white outline-none transition-[filter,box-shadow] duration-150 hover:z-10 hover:brightness-125 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-white ${selected ? "z-10 ring-2 ring-brand" : ""}`}
                  style={{ left: leaf.x0, top: leaf.y0, width: lw, height: lh, background: colorFor(q, color, news, maxNews) }}
                >
                  {showSym && (
                    <span className="num font-semibold leading-tight drop-shadow" style={{ fontSize: fs }}>
                      {q.symbol}
                    </span>
                  )}
                  {showVal && (
                    <span className="num leading-tight text-white/85 drop-shadow" style={{ fontSize: Math.max(9, fs * 0.62) }}>
                      {metricLabel(v, color)}
                    </span>
                  )}
                  {showPrice && (
                    <span className="num mt-0.5 leading-tight text-white/60" style={{ fontSize: Math.max(9, fs * 0.5) }}>
                      {formatPrice(q.price, q.decimals)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        );
      })}
      {hover && <AssetTooltip q={hover.q} x={hover.x} y={hover.y} news={news[hover.q.symbol] ?? 0} />}
    </div>
  );
}
