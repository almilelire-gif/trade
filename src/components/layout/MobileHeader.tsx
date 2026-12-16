"use client";
// Cabecera del móvil: logo, buscar y la cuenta. Respeta la muesca/isla del iPhone
// cuando la web se abre desde la pantalla de inicio.
import Link from "next/link";
import { Search } from "lucide-react";
import { useUI } from "@/components/providers/UIState";
import { useSession } from "@/components/providers/Session";
import { Avatar } from "@/components/ui/Avatar";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Popover } from "@/components/network/PostCard";
import { LiveStatus } from "./LiveStatus";
import { UserMenuItems } from "./UserMenu";

export function MobileHeader() {
  const { setCommandOpen } = useUI();
  const { me, ready, t, openAuth } = useSession();
  return (
    <header className="app-mobile-header fixed inset-x-0 top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-md lg:hidden">
      <div className="flex h-14 items-center gap-2 px-4">
        <Link href="/" className="mr-auto flex items-center" aria-label={t("nav.homeAria")}>
          <BrandLogo size={15} />
        </Link>
        <LiveStatus />
        <button onClick={() => setCommandOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-full text-soft hover:bg-hover hover:text-strong" aria-label={t("nav.searchShort")}>
          <Search className="h-[21px] w-[21px]" strokeWidth={1.9} />
        </button>
        {me ? (
          <Popover align="right" trigger={(toggle) => (
            <button onClick={toggle} className="ml-1 rounded-full" aria-label={t("nav.myProfile")}>
              <Avatar name={me.username} size={32} />
            </button>
          )}>
            {(close) => <UserMenuItems close={close} extended />}
          </Popover>
        ) : ready ? (
          <button onClick={() => openAuth("login")} className="btn btn-primary ml-1 h-9 rounded-full px-4 font-semibold">
            {t("nav.login")}
          </button>
        ) : null}
      </div>
    </header>
  );
}
