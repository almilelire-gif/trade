import type { Metadata } from "next";
import { Users } from "lucide-react";
import { TraderLeaderboard } from "@/components/social/TraderLeaderboard";
import { SocialActivity } from "@/components/social/SocialActivity";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Inversores" };

export default function SocialPage() {
  return (
    <>
      <PageHeader icon={Users} tone="violet" title="Inversores" subtitle="Descubre a quién seguir y qué están comprando o vendiendo. Todo en carteras simuladas." />
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <div className="xl:col-span-5 2xl:col-span-4">
          <div className="xl:sticky xl:top-24 [&>section]:max-h-[calc(100dvh-140px)]">
            <TraderLeaderboard />
          </div>
        </div>
        <div className="space-y-6 xl:col-span-7 2xl:col-span-8">
          <SocialActivity limit={30} columns={2} />
          <Disclaimer />
        </div>
      </div>
    </>
  );
}
