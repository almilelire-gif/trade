"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { useUI } from "@/components/providers/UIState";
import { useUser } from "@/components/providers/UserState";
import { Avatar } from "@/components/ui/Avatar";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { CHIP_TONES } from "@/components/ui/IconChip";
import { cn } from "@/lib/utils";
import { LiveStatus } from "./LiveStatus";
import { NAV, isActive } from "./nav";

export function TopBar() {
  const { setCommandOpen, openNewTrade } = useUI();
  const { handle, hydrated } = useUser();
  const pathname = usePathname();
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-line/70 bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-3 px-3 md:gap-4 md:px-6">
        <Link href="/" className="shrink-0" aria-label="Pulso Mercados - inicio">
          <BrandLogo />
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Navegación principal">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors",
                  active ? "bg-elevated text-fg" : "text-muted hover:bg-surface hover:text-fg",
                )}
              >
                <span className={cn("inline-flex h-6 w-6 items-center justify-center rounded-md", active ? CHIP_TONES[item.tone] : "text-dim")}>
                  <Icon className="h-4 w-4" />
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <button
          onClick={() => setCommandOpen(true)}
          className="ml-auto flex h-10 min-w-0 items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 text-sm text-dim transition-colors hover:border-line-strong hover:text-muted md:flex-1 lg:ml-0 lg:max-w-md"
          title="Buscar (Ctrl + K)"
          aria-label="Buscar (Ctrl+K)"
        >
          <Search className="h-4 w-4 shrink-0" />
          <span className="hidden truncate md:inline">Busca una empresa, cripto o inversor…</span>
          <kbd className="num ml-auto hidden shrink-0 rounded-md border border-line bg-canvas px-1.5 py-0.5 text-[10px] text-dim md:inline lg:hidden 2xl:inline">Ctrl K</kbd>
        </button>

        <div className="flex shrink-0 items-center gap-2 md:gap-3 lg:ml-auto">
          <LiveStatus />
          <button onClick={() => openNewTrade()} className="btn btn-primary h-10 rounded-xl px-3 text-sm md:px-4" aria-label="Publicar trade">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Publicar trade</span>
          </button>
          {hydrated && (
            <Link href={`/trader/${handle}`} title={`Mi perfil (@${handle})`} className="hidden shrink-0 sm:block">
              <Avatar name={handle} color="#3B82F6" size={34} />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
