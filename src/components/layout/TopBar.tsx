"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { useUI } from "@/components/providers/UIState";
import { useUser } from "@/components/providers/UserState";
import { Avatar } from "@/components/ui/Avatar";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { cn } from "@/lib/utils";
import { LiveStatus } from "./LiveStatus";
import { NAV, isActive } from "./nav";

export function TopBar() {
  const { setCommandOpen, openNewTrade } = useUI();
  const { handle, hydrated } = useUser();
  const pathname = usePathname();
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-3 md:gap-5 md:px-6">
        <Link href="/" className="mr-1 flex shrink-0 items-center" aria-label="Inversum - inicio">
          <BrandLogo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Navegación principal">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn("flex h-8 items-center rounded-md px-3 text-sm transition-colors", active ? "bg-hover text-strong" : "text-muted hover:text-strong")}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <button
          onClick={() => setCommandOpen(true)}
          className="ml-auto flex h-9 min-w-0 items-center gap-2.5 rounded-md border border-line-strong bg-canvas px-3 text-[13px] text-dim transition-colors hover:border-[#3A4152] hover:text-muted md:flex-1 lg:ml-2 lg:max-w-sm"
          title="Buscar (Ctrl + K)"
          aria-label="Buscar (Ctrl+K)"
        >
          <Search className="h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span className="hidden truncate md:inline">Buscar empresa, cripto o inversor</span>
          <kbd className="num ml-auto hidden shrink-0 text-[11px] text-dim md:inline lg:hidden 2xl:inline">Ctrl K</kbd>
        </button>

        <div className="flex shrink-0 items-center gap-2 md:gap-3 lg:ml-auto">
          <LiveStatus />
          <button onClick={() => openNewTrade()} className="btn btn-primary h-9 px-3 md:px-4" aria-label="Publicar operación">
            <Plus className="h-4 w-4 sm:hidden" />
            <span className="hidden sm:inline">Publicar operación</span>
          </button>
          {hydrated && (
            <Link href={`/trader/${handle}`} title={`Mi perfil (@${handle})`} className="hidden shrink-0 sm:block">
              <Avatar name={handle} size={32} />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
