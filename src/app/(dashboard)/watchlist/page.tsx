import type { Metadata } from "next";
import { Heart } from "lucide-react";
import { WatchlistPanel } from "@/components/watchlist/WatchlistPanel";
import { AlertsManager } from "@/components/watchlist/AlertsManager";
import { PaperPortfolio } from "@/components/watchlist/PaperPortfolio";
import { ProfileSettings } from "@/components/watchlist/ProfileSettings";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Favoritos" };

export default function WatchlistPage() {
  return (
    <>
      <PageHeader icon={Heart} tone="pink" title="Mis favoritos" subtitle="Tus activos, tus alertas de precio y tu cartera simulada, en un solo sitio" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          <WatchlistPanel className="max-h-[640px]" />
          <PaperPortfolio />
        </div>
        <div className="space-y-6 xl:col-span-5">
          <AlertsManager />
          <ProfileSettings />
        </div>
      </div>
    </>
  );
}
