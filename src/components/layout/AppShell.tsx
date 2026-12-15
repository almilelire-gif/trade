"use client";
import { useUI } from "@/components/providers/UIState";
import { cn } from "@/lib/utils";
import { TopBar } from "./TopBar";
import { MobileTabBar } from "./MobileTabBar";
import { TickerTape } from "./TickerTape";
import { CommandPalette } from "./CommandPalette";
import { AssetDrawer } from "@/components/asset-drawer/AssetDrawer";
import { NewTradeModal } from "@/components/social/NewTradeModal";
import { AlertsEngine } from "@/components/watchlist/AlertsEngine";
import { AuthModal } from "@/components/network/AuthModal";
import { ComposerModal } from "@/components/network/Composer";
import { ShareModal } from "@/components/network/ShareModal";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { drawerSymbol } = useUI();
  return (
    <>
      <TopBar />
      <main
        className={cn(
          "min-h-dvh pb-[calc(64px+env(safe-area-inset-bottom))] pt-14 transition-[padding] duration-200 lg:pb-10",
          drawerSymbol && "xl:pr-[440px]",
        )}
      >
        <TickerTape />
        <div className="mx-auto max-w-[1600px] px-3 pt-5 md:px-6 md:pt-6">{children}</div>
      </main>
      <MobileTabBar />
      <AssetDrawer />
      <CommandPalette />
      <NewTradeModal />
      <ComposerModal />
      <ShareModal />
      <AuthModal />
      <AlertsEngine />
    </>
  );
}
