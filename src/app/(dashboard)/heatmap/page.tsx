import type { Metadata } from "next";
import { HeatmapPanel } from "@/components/heatmap/HeatmapPanel";
import { SectorStats, GainersLosers } from "@/components/heatmap/SectorStats";
import { TWidePage } from "@/components/layout/Columns";

export const metadata: Metadata = { title: "Mercado" };

export default function HeatmapPage() {
  return (
    <TWidePage title="nav.market">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <HeatmapPanel className="h-[72dvh] min-h-[520px] xl:col-span-9" />
        <div className="space-y-6 xl:col-span-3">
          <GainersLosers />
          <SectorStats />
        </div>
      </div>
    </TWidePage>
  );
}
