"use client";
import { ArrowLeft } from "lucide-react";
import { Select } from "@/components/ui/Select";
import { SECTORS } from "@/lib/assets";
import type { SectorId } from "@/lib/types";
import { CATEGORY_OPTIONS, COLOR_OPTIONS, legendFor, type Category, type ColorMetric, type SizeMetric } from "./heatmapConfig";

export function HeatmapControls({
  category,
  setCategory,
  color,
  setColor,
  size,
  setSize,
  zoom,
  setZoom,
  maxNews,
  compact,
}: {
  category: Category;
  setCategory(c: Category): void;
  color: ColorMetric;
  setColor(c: ColorMetric): void;
  size: SizeMetric;
  setSize(s: SizeMetric): void;
  zoom: SectorId | null;
  setZoom(z: SectorId | null): void;
  maxNews: number;
  compact?: boolean;
}) {
  const legend = legendFor(color, maxNews);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {zoom ? (
        <button className="btn" onClick={() => setZoom(null)}>
          <ArrowLeft className="h-4 w-4" /> Volver · {SECTORS[zoom].label}
        </button>
      ) : (
        <Select label="Categoría" value={category} onChange={setCategory} options={CATEGORY_OPTIONS} />
      )}
      <Select label="Ver por" value={color} onChange={setColor} options={COLOR_OPTIONS} />
      {!compact && (
        <Select
          label="Tamaño"
          value={size}
          onChange={setSize}
          options={[
            { value: "mcap", label: "Valor en bolsa" },
            { value: "volume", label: "Dinero negociado hoy" },
          ]}
        />
      )}
      <div className="ml-auto hidden items-center gap-2 sm:flex" aria-label="Leyenda de color">
        <span className="num text-[11px] text-dim">{legend.labels[0]}</span>
        <span className="h-1.5 w-20 rounded-full" style={{ background: `linear-gradient(90deg, ${legend.stops.join(",")})` }} />
        <span className="num text-[11px] text-dim">{legend.labels[2]}</span>
      </div>
    </div>
  );
}
