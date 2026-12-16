"use client";
// Menú de la cuenta (perfil, ajustes, cerrar sesión), compartido por la barra
// lateral de escritorio y la cabecera del móvil.
import { useRouter } from "next/navigation";
import { Bookmark, LogOut, Settings, User, Users } from "lucide-react";
import { useSession } from "@/components/providers/Session";
import { useToast } from "@/components/providers/Toaster";
import { MenuItem } from "@/components/network/PostCard";

export function UserMenuItems({ close, extended = false }: { close(): void; extended?: boolean }) {
  const { me, t, logout } = useSession();
  const { toast } = useToast();
  const router = useRouter();
  if (!me) return null;
  const go = (href: string) => {
    close();
    router.push(href);
  };
  return (
    <>
      <div className="border-b border-line px-3 pb-2 pt-1.5">
        <p className="truncate text-sm font-semibold text-strong">{me.displayName}</p>
        <p className="truncate text-xs text-dim">@{me.username}</p>
      </div>
      <MenuItem icon={User} onClick={() => go(`/trader/${me.username}`)}>
        {t("nav.myProfile")}
      </MenuItem>
      {extended && (
        <>
          <MenuItem icon={Users} onClick={() => go("/social")}>
            {t("nav.investors")}
          </MenuItem>
          <MenuItem icon={Bookmark} onClick={() => go("/watchlist")}>
            {t("nav.watchlist")}
          </MenuItem>
        </>
      )}
      <MenuItem icon={Settings} onClick={() => go("/settings")}>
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
  );
}
