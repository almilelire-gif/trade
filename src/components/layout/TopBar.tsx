"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, MessagesSquare, PenSquare, Plus, Search, Settings, User } from "lucide-react";
import { useUI } from "@/components/providers/UIState";
import { useSession } from "@/components/providers/Session";
import { useToast } from "@/components/providers/Toaster";
import { Avatar } from "@/components/ui/Avatar";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { MenuItem, Popover } from "@/components/network/PostCard";
import { cn } from "@/lib/utils";
import { LiveStatus } from "./LiveStatus";
import { NAV, isActive } from "./nav";

export function UnreadBadge({ n, className }: { n: number; className?: string }) {
  if (!n) return null;
  return (
    <span className={cn("num absolute flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-surface", className)}>
      {n > 99 ? "99+" : n}
    </span>
  );
}

export function TopBar() {
  const { setCommandOpen, openNewTrade, openComposer } = useUI();
  const { me, ready, t, unread, openAuth, logout, requireAuth } = useSession();
  const { toast } = useToast();
  const pathname = usePathname();
  const router = useRouter();
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-3 md:gap-5 md:px-6">
        <Link href="/" className="mr-1 flex shrink-0 items-center" aria-label={t("nav.homeAria")}>
          <BrandLogo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Navegación principal">
          {NAV.filter((n) => n.top).map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn("flex h-8 items-center rounded-md px-3 text-sm transition-colors", active ? "bg-hover text-strong" : "text-muted hover:text-strong")}
              >
                {t(item.key)}
              </Link>
            );
          })}
        </nav>

        <button
          onClick={() => setCommandOpen(true)}
          className="ml-auto flex h-9 min-w-0 items-center gap-2.5 rounded-md border border-line-strong bg-canvas px-3 text-[13px] text-dim transition-colors hover:border-[#3A4152] hover:text-muted md:flex-1 lg:ml-2 lg:max-w-sm"
          title={`${t("nav.searchShort")} (Ctrl + K)`}
          aria-label={`${t("nav.searchShort")} (Ctrl+K)`}
        >
          <Search className="h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span className="hidden truncate md:inline">{t("nav.search")}</span>
          <kbd className="num ml-auto hidden shrink-0 text-[11px] text-dim md:inline lg:hidden 2xl:inline">Ctrl K</kbd>
        </button>

        <div className="flex shrink-0 items-center gap-1.5 md:gap-2.5 lg:ml-auto">
          <LiveStatus />
          {me && (
            <Link
              href="/messages"
              className={cn("relative hidden h-9 w-9 items-center justify-center rounded-md transition-colors hover:bg-hover sm:flex", pathname.startsWith("/messages") ? "text-strong" : "text-muted")}
              title={t("nav.messages")}
              aria-label={`${t("nav.messages")}${unread ? ` (${unread})` : ""}`}
            >
              <MessagesSquare className="h-[19px] w-[19px]" strokeWidth={1.8} />
              <UnreadBadge n={unread} className="-right-0.5 -top-0.5" />
            </Link>
          )}
          <Popover
            align="right"
            trigger={(toggle) => (
              <button onClick={() => requireAuth() && toggle()} className="btn btn-primary h-9 px-3 md:px-4" aria-label={t("nav.post")}>
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">{t("nav.post")}</span>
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
          {ready && !me && (
            <button onClick={() => openAuth("login")} className="btn h-9 px-3">
              {t("nav.login")}
            </button>
          )}
          {me && (
            <Popover
              align="right"
              trigger={(toggle) => (
                <button onClick={toggle} title={`@${me.username}`} className="hidden shrink-0 rounded-full sm:block" aria-label={t("nav.myProfile")}>
                  <Avatar name={me.username} size={32} />
                </button>
              )}
            >
              {(close) => (
                <>
                  <div className="border-b border-line px-3 pb-2 pt-1.5">
                    <p className="truncate text-sm font-medium text-strong">{me.displayName}</p>
                    <p className="truncate text-xs text-dim">@{me.username}</p>
                  </div>
                  <MenuItem
                    icon={User}
                    onClick={() => {
                      close();
                      router.push(`/trader/${me.username}`);
                    }}
                  >
                    {t("nav.myProfile")}
                  </MenuItem>
                  <MenuItem
                    icon={Settings}
                    onClick={() => {
                      close();
                      router.push("/settings");
                    }}
                  >
                    {t("nav.settings")}
                  </MenuItem>
                  <MenuItem
                    icon={LogOut}
                    onClick={async () => {
                      close();
                      await logout();
                      toast({ tone: "info", title: t("auth.loggedOut") });
                    }}
                  >
                    {t("nav.logout")}
                  </MenuItem>
                </>
              )}
            </Popover>
          )}
        </div>
      </div>
    </header>
  );
}
