import type { Metadata } from "next";
import { WatchlistPanel } from "@/components/watchlist/WatchlistPanel";
import { AlertsManager } from "@/components/watchlist/AlertsManager";
import { PaperPortfolio } from "@/components/watchlist/PaperPortfolio";
import { ProfileSettings } from "@/components/watchlist/ProfileSettings";

export const metadata: Metadata = { title: "Watchlist & Alertas" };

export default function WatchlistPage() {
  return (
    <div className="grid grid-cols-1 gap-3 p-2 md:p-3 xl:grid-cols-12">
      <h1 className="sr-only">Watchlist y alertas</h1>
      <div className="space-y-3 xl:col-span-7">
        <WatchlistPanel className="max-h-[560px]" />
        <PaperPortfolio />
      </div>
      <div className="space-y-3 xl:col-span-5">
        <AlertsManager />
        <ProfileSettings />
      </div>
    </div>
  );
}
