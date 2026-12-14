import type { Metadata } from "next";
import { HeatmapPanel } from "@/components/heatmap/HeatmapPanel";
import { SectorStats, GainersLosers } from "@/components/heatmap/SectorStats";

export const metadata: Metadata = { title: "Mapa de Calor" };

export default function HeatmapPage() {
  return (
    <div className="grid grid-cols-1 gap-3 p-2 md:p-3 xl:grid-cols-12">
      <h1 className="sr-only">Mapa de calor</h1>
      <HeatmapPanel className="h-[70dvh] min-h-[480px] xl:col-span-9 xl:h-[calc(100dvh-72px)]" />
      <div className="space-y-3 xl:col-span-3 xl:h-[calc(100dvh-72px)] xl:overflow-y-auto">
        <SectorStats />
        <GainersLosers />
      </div>
    </div>
  );
}
