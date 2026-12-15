"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { User } from "lucide-react";
import { useSession } from "@/components/providers/Session";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import { NAV, isActive } from "./nav";
import { UnreadBadge } from "./TopBar";

export function MobileTabBar() {
  const pathname = usePathname();
  const { me, t, unread, openAuth } = useSession();
  const profileHref = me ? `/trader/${me.username}` : null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Navegación">
      {NAV.filter((n) => n.mobile).map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn("relative flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px]", active ? "text-strong" : "text-dim")}
          >
            {active && <span className="absolute inset-x-5 top-0 h-0.5 bg-brand" />}
            <span className="relative">
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
              {item.href === "/messages" && <UnreadBadge n={unread} className="-right-2.5 -top-1.5" />}
            </span>
            {t(item.key)}
          </Link>
        );
      })}
      {profileHref ? (
        <Link href={profileHref} className={cn("relative flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px]", pathname === profileHref ? "text-strong" : "text-dim")}>
          {pathname === profileHref && <span className="absolute inset-x-5 top-0 h-0.5 bg-brand" />}
          <Avatar name={me!.username} size={20} />
          {t("nav.profile")}
        </Link>
      ) : (
        <button onClick={() => openAuth("login")} className="flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] text-dim">
          <User className="h-[18px] w-[18px]" strokeWidth={1.8} />
          {t("nav.login")}
        </button>
      )}
    </nav>
  );
}
