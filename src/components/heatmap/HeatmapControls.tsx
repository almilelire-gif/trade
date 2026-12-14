"use client";
import { ArrowLeft } from "lucide-react";
import { Segmented } from "@/components/ui/Segmented";
import { SECTORS } from "@/lib/assets";
import type { SectorId } from "@/lib/types";
import { COLOR_OPTIONS, legendFor, type ColorMetric, type SizeMetric, type SizeScale } from "./heatmapConfig";

export function HeatmapControls({
  color,
  setColor,
  size,
  setSize,
  scale,
  setScale,
  zoom,
  setZoom,
  maxNews,
  compact,
}: {
  color: ColorMetric;
  setColor(c: ColorMetric): void;
  size: SizeMetric;
  setSize(s: SizeMetric): void;
  scale: SizeScale;
  setScale(s: SizeScale): void;
  zoom: SectorId | null;
  setZoom(z: SectorId | null): void;
  maxNews: number;
  compact?: boolean;
}) {
  const legend = legendFor(color, maxNews);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {zoom && (
        <button className="btn h-7 px-2 text-[11px]" onClick={() => setZoom(null)}>
          <ArrowLeft className="h-3 w-3" /> {SECTORS[zoom].label}
        </button>
      )}
      <Segmented size="xs" value={color} onChange={setColor} options={COLOR_OPTIONS} />
      {!compact && (
        <>
          <Segmented
            size="xs"
            value={size}
            onChange={setSize}
            options={[
              { value: "mcap", label: "Market Cap", title: "Tamaño por capitalización" },
              { value: "volume", label: "Volumen", title: "Tamaño por volumen 24h" },
            ]}
          />
          <Segmented
            size="xs"
            value={scale}
            onChange={setScale}
            options={[
              { value: "balanced", label: "Equilibrado", title: "Comprime diferencias para que todos los sectores sean visibles" },
              { value: "linear", label: "Proporcional", title: "Área estrictamente proporcional" },
            ]}
          />
        </>
      )}
      <div className="ml-auto flex items-center gap-2" aria-label="Leyenda de color">
        <span className="num text-[10px] text-dim">{legend.labels[0]}</span>
        <span className="h-2 w-24 rounded-full" style={{ background: `linear-gradient(90deg, ${legend.stops.join(",")})` }} />
        <span className="num text-[10px] text-dim">{legend.labels[2]}</span>
      </div>
    </div>
  );
}
