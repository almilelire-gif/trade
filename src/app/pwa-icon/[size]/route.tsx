import { appIconResponse } from "@/lib/appIcon";

// Iconos PNG para el manifest (Android / PWA): /pwa-icon/192, /pwa-icon/512, /pwa-icon/512-maskable.
export const dynamic = "force-static";
export function generateStaticParams() {
  return [{ size: "192" }, { size: "512" }, { size: "512-maskable" }];
}

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const maskable = size.endsWith("-maskable");
  const px = Number.parseInt(size, 10);
  if (px !== 192 && px !== 512) return new Response("Not found", { status: 404 });
  return appIconResponse(px, { maskable });
}
