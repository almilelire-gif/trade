"use client";
import { useUI } from "@/components/providers/UIState";
import { cn } from "@/lib/utils";
import { TopBar } from "./TopBar";
import { Sidebar, MobileTabBar } from "./Sidebar";
import { CommandPalette } from "./CommandPalette";
import { AssetDrawer } from "@/components/asset-drawer/AssetDrawer";
import { NewTradeModal } from "@/components/social/NewTradeModal";
import { AlertsEngine } from "@/components/watchlist/AlertsEngine";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { sidebarCollapsed, drawerSymbol } = useUI();
  return (
    <>
      <TopBar />
      <Sidebar />
      <main
        className={cn(
          "min-h-dvh pb-[calc(56px+env(safe-area-inset-bottom))] pt-12 transition-[padding] duration-200 md:pb-0",
          sidebarCollapsed ? "md:pl-14" : "md:pl-[220px]",
          drawerSymbol && "lg:pr-[440px]",
        )}
      >
        {children}
      </main>
      <MobileTabBar />
      <AssetDrawer />
      <CommandPalette />
      <NewTradeModal />
      <AlertsEngine />
    </>
  );
}
