"use client";
import Link from "next/link";
import { useSession } from "@/components/providers/Session";
import { Avatar } from "@/components/ui/Avatar";
import { SectionHeader } from "@/components/ui/PageHeader";

/** Resumen de la cuenta con accesos a perfil y ajustes (o a crear cuenta). */
export function ProfileSettings() {
  const { me, t, openAuth } = useSession();
  return (
    <section className="panel">
      <SectionHeader title={t("nav.myProfile")} subtitle={me ? t("settings.signedInAs", { user: me.username }) : t("settings.anonymous")} />
      <div className="flex items-center gap-4 px-5 pb-5">
        {me ? (
          <>
            <Avatar name={me.username} size={48} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-strong">{me.displayName}</p>
              <p className="num text-xs text-dim">
                {me.followers} {t("common.followers")} · {me.following} {t("common.following")}
              </p>
            </div>
            <Link href={`/trader/${me.username}`} className="btn h-9">
              {t("nav.profile")}
            </Link>
            <Link href="/settings" className="btn btn-ghost h-9">
              {t("nav.settings")}
            </Link>
          </>
        ) : (
          <div className="flex gap-2">
            <button className="btn btn-primary h-9" onClick={() => openAuth("signup")}>
              {t("nav.signup")}
            </button>
            <button className="btn h-9" onClick={() => openAuth("login")}>
              {t("nav.login")}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
