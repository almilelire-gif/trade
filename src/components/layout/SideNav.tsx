"use client";
// Navegación lateral de escritorio, al estilo X/Instagram: logo, secciones con
// icono, botón «Publicar» y la cuenta abajo. En pantallas medianas se queda en iconos.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal, PenSquare, Plus, Search, Settings, User } from "lucide-react";
import { useUI } from "@/components/providers/UIState";
import { useSession } from "@/components/providers/Session";
import { Avatar } from "@/components/ui/Avatar";
import { BrandLogo, BrandMark } from "@/components/ui/BrandLogo";
import { MenuItem, Popover } from "@/components/network/PostCard";
import { cn } from "@/lib/utils";
import { NAV, isActive, type NavItem } from "./nav";
import { UnreadBadge } from "./UnreadBadge";
import { UserMenuItems } from "./UserMenu";

function Item({ href, label, icon: Icon, active, badge }: { href: string; label: string; icon: NavItem["icon"]; active: boolean; badge?: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      title={label}
      className={cn(
        "group flex h-12 items-center gap-4 rounded-full px-3 text-[17px] transition-colors hover:bg-hover xl:pr-5",
        active ? "font-semibold text-strong" : "text-soft hover:text-strong",
      )}
    >
      <span className="relative">
        <Icon className="h-[24px] w-[24px]" strokeWidth={active ? 2.4 : 1.8} />
        {badge ? <UnreadBadge n={badge} className="-right-2 -top-1.5" /> : null}
      </span>
      <span className="hidden xl:inline">{label}</span>
    </Link>
  );
}

export function SideNav() {
  const pathname = usePathname();
  const { setCommandOpen, openComposer, openNewTrade } = useUI();
  const { me, ready, t, unread, openAuth, requireAuth } = useSession();
  const profileHref = me ? `/trader/${me.username}` : null;

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[76px] flex-col border-r border-line px-3 pb-4 pt-3 lg:flex xl:w-[260px]">
      <Link href="/" className="mb-3 flex h-12 items-center rounded-full px-3 hover:bg-hover xl:px-4" aria-label={t("nav.homeAria")}>
        <BrandMark size={26} className="text-[#D3D6DB] xl:hidden" />
        <BrandLogo className="hidden xl:inline-flex" size={18} />
      </Link>

      <nav className="flex flex-col gap-1" aria-label="Navegación principal">
        {NAV.map((item) => (
          <Item key={item.href} href={item.href} label={t(item.key)} icon={item.icon} active={isActive(pathname, item.href)} badge={item.href === "/messages" ? unread : undefined} />
        ))}
        <button
          onClick={() => setCommandOpen(true)}
          title={`${t("nav.searchShort")} (Ctrl + K)`}
          className="flex h-12 items-center gap-4 rounded-full px-3 text-[17px] text-soft transition-colors hover:bg-hover hover:text-strong xl:pr-5"
        >
          <Search className="h-[24px] w-[24px]" strokeWidth={1.8} />
          <span className="hidden xl:inline">{t("nav.searchShort")}</span>
        </button>
        {profileHref && <Item href={profileHref} label={t("nav.profile")} icon={User} active={pathname === profileHref} />}
        {me && <Item href="/settings" label={t("nav.settings")} icon={Settings} active={pathname.startsWith("/settings")} />}
      </nav>

      <Popover
        trigger={(toggle) => (
          <button
            onClick={() => requireAuth() && toggle()}
            className="btn btn-primary mt-5 h-12 w-12 rounded-full px-0 text-[15px] font-semibold xl:w-full"
            aria-label={t("nav.post")}
          >
            <Plus className="h-5 w-5 xl:hidden" />
            <span className="hidden xl:inline">{t("nav.post")}</span>
          </button>
        )}
      >
        {(close) => (
          <>
            <MenuItem
              icon={PenSquare}
              onClick={() => {
                close();
                openComposer();
              }}
            >
              {t("composer.title")}
            </MenuItem>
            <MenuItem
              icon={Plus}
              onClick={() => {
                close();
                openNewTrade();
              }}
            >
              {t("nav.publishTrade")}
            </MenuItem>
          </>
        )}
      </Popover>

      <div className="mt-auto">
        {me ? (
          <Popover
            up
            trigger={(toggle) => (
              <button onClick={toggle} className="flex w-full items-center gap-3 rounded-full p-2 text-left transition-colors hover:bg-hover" aria-label={t("nav.myProfile")}>
                <Avatar name={me.username} size={40} />
                <span className="hidden min-w-0 flex-1 xl:block">
                  <span className="block truncate text-sm font-semibold text-strong">{me.displayName}</span>
                  <span className="block truncate text-[13px] text-dim">@{me.username}</span>
                </span>
                <MoreHorizontal className="hidden h-5 w-5 text-dim xl:block" />
              </button>
            )}
          >
            {(close) => <UserMenuItems close={close} />}
          </Popover>
        ) : ready ? (
          <div className="hidden space-y-2 xl:block">
            <button className="btn h-11 w-full rounded-full text-sm font-semibold" onClick={() => openAuth("signup")}>
              {t("nav.signup")}
            </button>
            <button className="btn btn-ghost h-11 w-full rounded-full text-sm" onClick={() => openAuth("login")}>
              {t("nav.login")}
            </button>
          </div>
        ) : null}
        {ready && !me && (
          <button className="btn h-12 w-12 rounded-full px-0 xl:hidden" onClick={() => openAuth("login")} aria-label={t("nav.login")} title={t("nav.login")}>
            <User className="h-5 w-5" />
          </button>
        )}
      </div>
    </aside>
  );
}
