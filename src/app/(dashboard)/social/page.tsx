import type { Metadata } from "next";
import { TraderLeaderboard } from "@/components/social/TraderLeaderboard";
import { SocialActivity } from "@/components/social/SocialActivity";
import { Disclaimer } from "@/components/ui/Disclaimer";

export const metadata: Metadata = { title: "Social Trades & Carteras" };

export default function SocialPage() {
  return (
    <div className="space-y-3 p-2 md:p-3">
      <h1 className="sr-only">Social trades y carteras</h1>
      <Disclaimer />
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="h-[600px] xl:col-span-7 xl:h-[calc(100dvh-150px)] [&>section]:h-full">
          <TraderLeaderboard />
        </div>
        <SocialActivity className="h-[640px] xl:col-span-5 xl:h-[calc(100dvh-150px)]" />
      </div>
    </div>
  );
}
