"use client";
// Barra inferior del móvil al estilo Instagram: iconos y un botón central para publicar.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { useSession } from "@/components/providers/Session";
import { useUI } from "@/components/providers/UIState";
import { cn } from "@/lib/utils";
import { NAV, isActive } from "./nav";
import { UnreadBadge } from "./UnreadBadge";

export function MobileTabBar() {
  const pathname = usePathname();
  const { t, unread, requireAuth } = useSession();
  const { openComposer } = useUI();
  const items = NAV.filter((n) => n.mobile);
  const tab = (item: (typeof items)[number]) => {
    const active = isActive(pathname, item.href);
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        aria-label={t(item.key)}
        className={cn("flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium", active ? "text-strong" : "text-dim")}
      >
        <span className="relative">
          <Icon className="h-[23px] w-[23px]" strokeWidth={active ? 2.4 : 1.8} />
          {item.href === "/messages" && <UnreadBadge n={unread} className="-right-2.5 -top-1.5" />}
        </span>
        {t(item.key)}
      </Link>
    );
  };
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center border-t border-line bg-canvas/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden" aria-label="Navegación">
      {items.slice(0, 2).map(tab)}
      <div className="flex flex-1 justify-center">
        <button
          onClick={() => requireAuth() && openComposer()}
          className="flex h-10 w-12 items-center justify-center rounded-xl bg-brand text-white shadow-lg shadow-brand/25 active:scale-95"
          aria-label={t("nav.post")}
        >
          <Plus className="h-6 w-6" strokeWidth={2.2} />
        </button>
      </div>
      {items.slice(2).map(tab)}
    </nav>
  );
}
