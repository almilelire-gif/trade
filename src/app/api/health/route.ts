import { json } from "@/lib/api";
import { getStore, storeInfo } from "@/services/store";
import { finnhubEnabled } from "@/services/providers/finnhubProvider";
import { alphaVantageEnabled } from "@/services/providers/alphaVantageProvider";
import { engineHealth } from "@/services/providers/engineProvider";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  await getStore().catch(() => undefined);
  return json({
    ok: true,
    time: new Date().toISOString(),
    store: storeInfo(),
    engine: await engineHealth(),
    providers: {
      finnhub: finnhubEnabled(),
      alphaVantage: alphaVantageEnabled(),
      yahoo: process.env.DISABLE_YAHOO !== "true",
      demoMode: process.env.DEMO_MODE === "true",
      cronSecret: !!process.env.CRON_SECRET,
    },
  });
}
