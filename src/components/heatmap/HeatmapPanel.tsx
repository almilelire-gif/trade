"use client";
import { useMemo, useState } from "react";
import { LayoutGrid, Maximize2 } from "lucide-react";
import Link from "next/link";
import { useMarket, useNewsCounts } from "@/hooks/queries";
import type { SectorId } from "@/lib/types";
import { SectionHeader } from "@/components/ui/PageHeader";
import { HeatmapControls } from "./HeatmapControls";
import { TreemapCanvas } from "./TreemapCanvas";
import { COLOR_HINT, type Category, type ColorMetric, type SizeMetric } from "./heatmapConfig";

export function HeatmapPanel({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const { quotes, isLoading } = useMarket();
  const news = useNewsCounts();
  const [category, setCategory] = useState<Category>("all");
  const [color, setColor] = useState<ColorMetric>("1d");
  const [size, setSize] = useState<SizeMetric>("mcap");
  const [zoom, setZoom] = useState<SectorId | null>(null);
  const maxNews = useMemo(() => Math.max(0, ...Object.values(news)), [news]);
  const simulated = quotes.filter((q) => q.quality === "simulated").length;
  const sizeHint = size === "mcap" ? "Tamaño = importancia en el mercado" : "Tamaño = dinero negociado hoy";

  return (
    <section className={`panel flex min-h-0 flex-col ${className}`}>
      <SectionHeader
        icon={compact ? LayoutGrid : undefined}
        tone="emerald"
        title="Mapa de mercado"
        subtitle={`${sizeHint} · ${COLOR_HINT[color]}`}
        right={
          compact ? (
            <Link href="/heatmap" className="btn btn-ghost h-9 w-9 px-0" title="Ver a pantalla completa" aria-label="Ver a pantalla completa">
              <Maximize2 className="h-4 w-4" />
            </Link>
          ) : simulated > 0 && !isLoading ? (
            <span className="text-xs text-dim" title="Activos sin fuente real disponible ahora mismo: se muestran con un simulador realista">
              {simulated} de {quotes.length} valores simulados
            </span>
          ) : null
        }
      />
      <div className="px-5 pb-3">
        <HeatmapControls
          category={category}
          setCategory={(c) => {
            setCategory(c);
            setZoom(null);
          }}
          color={color}
          setColor={setColor}
          size={size}
          setSize={setSize}
          zoom={zoom}
          setZoom={setZoom}
          maxNews={maxNews}
          compact={compact}
        />
      </div>
      <div className="min-h-0 flex-1 px-3 pb-3">
        <TreemapCanvas quotes={quotes} color={color} size={size} scale="balanced" category={category} zoom={zoom} onZoom={setZoom} news={news} />
      </div>
    </section>
  );
}
