"use client";
// Estructura de la app: navegación lateral (escritorio) o cabecera + barra inferior
// (móvil), y el contenido de cada página en el centro.
import { useUI } from "@/components/providers/UIState";
import { cn } from "@/lib/utils";
import { SideNav } from "./SideNav";
import { MobileHeader } from "./MobileHeader";
import { MobileTabBar } from "./MobileTabBar";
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
      <SideNav />
      <MobileHeader />
      <main className={cn("app-main min-h-dvh transition-[padding] duration-200 lg:pl-[76px] xl:pl-[260px]", drawerSymbol && "2xl:pr-[440px]")}>{children}</main>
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
