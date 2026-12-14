"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { CHIP_TONES } from "@/components/ui/IconChip";
import { NAV, isActive } from "./nav";

export function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-canvas/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Navegación">
      {NAV.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link key={item.href} href={item.href} className={cn("flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium", active ? "text-fg" : "text-dim")}>
            <span className={cn("inline-flex h-7 w-9 items-center justify-center rounded-lg", active && CHIP_TONES[item.tone])}>
              <Icon className="h-[18px] w-[18px]" />
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
