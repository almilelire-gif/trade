"use client";
import { useMemo, useState } from "react";
import { LayoutGrid, Maximize2 } from "lucide-react";
import Link from "next/link";
import { useMarket, useNewsCounts } from "@/hooks/queries";
import { useUI } from "@/components/providers/UIState";
import type { SectorId } from "@/lib/types";
import { HeatmapControls } from "./HeatmapControls";
import { TreemapCanvas } from "./TreemapCanvas";
import type { ColorMetric, SizeMetric, SizeScale } from "./heatmapConfig";

export function HeatmapPanel({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const { quotes, isLoading } = useMarket();
  const news = useNewsCounts();
  const { marketFilter } = useUI();
  const [color, setColor] = useState<ColorMetric>("1d");
  const [size, setSize] = useState<SizeMetric>("mcap");
  const [scale, setScale] = useState<SizeScale>("balanced");
  const [zoom, setZoom] = useState<SectorId | null>(null);
  const maxNews = useMemo(() => Math.max(0, ...Object.values(news)), [news]);
  const simulated = quotes.filter((q) => q.quality === "simulated").length;

  return (
    <section className={`panel flex min-h-0 flex-col ${className}`}>
      <div className="panel-header h-auto min-h-10 flex-wrap py-1.5">
        <div className="panel-title">
          <LayoutGrid className="h-3.5 w-3.5" /> Mapa de calor
          {simulated > 0 && !isLoading && (
            <span className="num font-normal normal-case tracking-normal text-dim" title="Activos sin fuente real disponible ahora mismo">
              · {quotes.length - simulated} reales / {simulated} simulados
            </span>
          )}
        </div>
        {compact && (
          <Link href="/heatmap" className="btn btn-ghost h-7 px-2 text-[11px]" title="Pantalla completa">
            <Maximize2 className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      <div className="px-3 pt-2">
        <HeatmapControls
          color={color}
          setColor={setColor}
          size={size}
          setSize={setSize}
          scale={scale}
          setScale={setScale}
          zoom={zoom}
          setZoom={setZoom}
          maxNews={maxNews}
          compact={compact}
        />
      </div>
      <div className="min-h-0 flex-1 p-2">
        <TreemapCanvas quotes={quotes} color={color} size={size} scale={scale} filter={marketFilter} zoom={zoom} onZoom={setZoom} news={news} />
      </div>
    </section>
  );
}
