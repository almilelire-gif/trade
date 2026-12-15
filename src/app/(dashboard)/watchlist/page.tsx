import type { Metadata } from "next";
import { WatchlistPanel } from "@/components/watchlist/WatchlistPanel";
import { AlertsManager } from "@/components/watchlist/AlertsManager";
import { PaperPortfolio } from "@/components/watchlist/PaperPortfolio";
import { ProfileSettings } from "@/components/watchlist/ProfileSettings";
import { TPageHeader } from "@/components/ui/TPageHeader";

export const metadata: Metadata = { title: "Favoritos" };

export default function WatchlistPage() {
  return (
    <>
      <TPageHeader title="page.watchlistTitle" subtitle="page.watchlistSubtitle" />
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
