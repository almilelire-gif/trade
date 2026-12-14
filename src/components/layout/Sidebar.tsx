"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsLeft, ChevronsRight, HeartPulse } from "lucide-react";
import { useUI } from "@/components/providers/UIState";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebar } = useUI();
  return (
    <aside
      className={cn(
        "fixed bottom-0 left-0 top-12 z-30 hidden flex-col border-r border-line bg-canvas transition-[width] duration-200 ease-out md:flex",
        sidebarCollapsed ? "w-14" : "w-[220px]",
      )}
    >
      <nav className="flex flex-1 flex-col gap-1 p-2" aria-label="Navegación principal">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={sidebarCollapsed ? item.label : undefined}
              className={cn(
                "group relative flex h-10 items-center gap-3 rounded-md px-[11px] text-sm transition-colors",
                active ? "bg-elevated text-fg" : "text-dim hover:bg-surface hover:text-fg",
              )}
            >
              {active && <span className="absolute left-0 top-2 h-6 w-[2px] rounded-r bg-brand" />}
              <Icon className={cn("h-[18px] w-[18px] shrink-0", active && "text-brand")} />
              <span className={cn("truncate transition-opacity", sidebarCollapsed ? "pointer-events-none opacity-0" : "opacity-100")}>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-line p-2">
        <a
          href="/api/health"
          target="_blank"
          rel="noreferrer"
          className="mb-1 flex h-9 items-center gap-3 rounded-md px-[11px] text-xs text-dim hover:bg-surface hover:text-fg"
          title="Estado del sistema (JSON)"
        >
          <HeartPulse className="h-4 w-4 shrink-0" />
          {!sidebarCollapsed && <span>Estado del sistema</span>}
        </a>
        <button onClick={toggleSidebar} className="flex h-9 w-full items-center gap-3 rounded-md px-[11px] text-xs text-dim hover:bg-surface hover:text-fg" aria-label={sidebarCollapsed ? "Expandir menú" : "Colapsar menú"}>
          {sidebarCollapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
          {!sidebarCollapsed && <span>Colapsar</span>}
        </button>
      </div>
    </aside>
  );
}

export function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-canvas/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Navegación">
      {NAV.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link key={item.href} href={item.href} className={cn("flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[10px]", active ? "text-fg" : "text-dim")}>
            <Icon className={cn("h-5 w-5", active && "text-brand")} />
            {item.short}
          </Link>
        );
      })}
    </nav>
  );
}
