import type { Metadata } from "next";
import { LiveFeedStream } from "@/components/feed/LiveFeedStream";
import { CommunityComposer } from "@/components/feed/CommunityComposer";
import { TrendingTickers, SentimentGauge } from "@/components/feed/RadarSidebar";
import { TopMovers } from "@/components/feed/TopMovers";
import { TPageHeader } from "@/components/ui/TPageHeader";

export const metadata: Metadata = { title: "Noticias" };

export default function FeedPage() {
  return (
    <>
      <TPageHeader title="page.newsTitle" subtitle="page.newsSubtitle" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <CommunityComposer />
          <LiveFeedStream showSearch title="Todas las noticias" className="h-[calc(100dvh-200px)] min-h-[560px]" />
        </div>
        <aside className="space-y-6 xl:col-span-4">
          <SentimentGauge />
          <TopMovers count={4} />
          <TrendingTickers />
        </aside>
      </div>
    </>
  );
}
