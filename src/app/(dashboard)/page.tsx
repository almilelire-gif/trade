import { Sparkles } from "lucide-react";
import { WhatsHappening } from "@/components/home/WhatsHappening";
import { HeatmapPanel } from "@/components/heatmap/HeatmapPanel";
import { LiveFeedStream } from "@/components/feed/LiveFeedStream";
import { SocialActivity } from "@/components/social/SocialActivity";
import { PageHeader } from "@/components/ui/PageHeader";

// Resumen: lo importante en un vistazo → mapa + última hora → comunidad.
export default function HomePage() {
  return (
    <div className="space-y-8">
      <div>
        <PageHeader icon={Sparkles} tone="blue" title="¿Qué está pasando ahora?" subtitle="Lo importante del mercado, explicado en un vistazo" className="mb-5" />
        <WhatsHappening />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <HeatmapPanel compact className="h-[520px] lg:col-span-3 lg:h-[640px]" />
        <LiveFeedStream dense limit={40} tabs={["all", "high", "watchlist"]} className="h-[640px] lg:col-span-2" />
      </div>
      <SocialActivity compact limit={6} />
    </div>
  );
}
