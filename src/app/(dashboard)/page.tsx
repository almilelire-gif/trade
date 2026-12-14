import { WhatsHappening } from "@/components/home/WhatsHappening";
import { HeatmapPanel } from "@/components/heatmap/HeatmapPanel";
import { LiveFeedStream } from "@/components/feed/LiveFeedStream";
import { SocialActivity } from "@/components/social/SocialActivity";
import { TodayLine } from "@/components/home/TodayLine";

// Resumen: lo importante en un vistazo → mapa + última hora → comunidad.
export default function HomePage() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1 pb-1">
        <h1 className="text-xl font-semibold text-strong">Resumen del mercado</h1>
        <TodayLine />
      </div>
      <WhatsHappening />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <HeatmapPanel compact className="h-[520px] lg:col-span-7 lg:h-[660px]" />
        <LiveFeedStream dense limit={40} tabs={["all", "high", "watchlist"]} title="Última hora" subtitle="Noticias y redes, clasificadas por impacto" className="h-[660px] lg:col-span-5" />
      </div>
      <div className="pt-4">
        <SocialActivity compact limit={6} />
      </div>
    </div>
  );
}
