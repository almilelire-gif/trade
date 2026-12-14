import type { Metadata } from "next";
import { LiveFeedStream } from "@/components/feed/LiveFeedStream";
import { CommunityComposer } from "@/components/feed/CommunityComposer";
import { TrendingTickers, SentimentGauge } from "@/components/feed/RadarSidebar";
import { TopMovers } from "@/components/feed/TopMovers";

export const metadata: Metadata = { title: "Radar de Noticias & Social" };

export default function FeedPage() {
  return (
    <div className="grid grid-cols-1 gap-3 p-2 md:p-3 xl:grid-cols-12">
      <h1 className="sr-only">Radar de noticias y social</h1>
      <div className="space-y-3 xl:col-span-8">
        <CommunityComposer />
        <LiveFeedStream showSearch className="h-[calc(100dvh-210px)] min-h-[520px]" />
      </div>
      <aside className="space-y-3 xl:col-span-4">
        <SentimentGauge />
        <TrendingTickers />
        <div className="hidden xl:block">
          <TopMovers count={4} stacked />
        </div>
      </aside>
    </div>
  );
}
