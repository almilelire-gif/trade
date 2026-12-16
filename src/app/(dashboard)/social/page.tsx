import type { Metadata } from "next";
import { TraderLeaderboard } from "@/components/social/TraderLeaderboard";
import { SocialActivity } from "@/components/social/SocialActivity";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { TWidePage } from "@/components/layout/Columns";

export const metadata: Metadata = { title: "Inversores" };

export default function SocialPage() {
  return (
    <TWidePage title="nav.investors" subtitle="page.investorsSubtitle">
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <div className="xl:col-span-5 2xl:col-span-4">
          <div className="xl:sticky xl:top-6 [&>section]:max-h-[calc(100dvh-48px)]">
            <TraderLeaderboard />
          </div>
        </div>
        <div className="space-y-6 xl:col-span-7 2xl:col-span-8">
          <SocialActivity limit={30} columns={2} />
          <Disclaimer />
        </div>
      </div>
    </TWidePage>
  );
}
