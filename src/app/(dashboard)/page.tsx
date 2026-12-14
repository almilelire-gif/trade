import { TopMovers } from "@/components/feed/TopMovers";
import { HeatmapPanel } from "@/components/heatmap/HeatmapPanel";
import { LiveFeedStream } from "@/components/feed/LiveFeedStream";
import { WatchlistPanel } from "@/components/watchlist/WatchlistPanel";
import { SocialActivity } from "@/components/social/SocialActivity";

// Centro de Mando: Bento workspace (mapa + feed en vivo + contexto).
export default function CommandCenter() {
  return (
    <div className="space-y-3 p-2 md:p-3">
      <h1 className="sr-only">Centro de Mando</h1>
      <TopMovers />
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <HeatmapPanel compact className="h-[440px] md:h-[540px] xl:col-span-8" />
        <div className="relative h-[640px] xl:col-span-4 xl:row-span-2 xl:h-auto">
          <LiveFeedStream dense className="h-full xl:absolute xl:inset-0" />
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:col-span-8">
          <WatchlistPanel compact className="h-[380px]" />
          <SocialActivity compact limit={20} className="h-[380px]" />
        </div>
      </div>
    </div>
  );
}
