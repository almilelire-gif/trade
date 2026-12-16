"use client";
import { useState } from "react";
import { useSession } from "@/components/providers/Session";
import { useToast } from "@/components/providers/Toaster";
import { cn } from "@/lib/utils";

/** Seguir / dejar de seguir (persistido en la base de datos; pide sesión). */
export function FollowButton({ username, className }: { username: string; className?: string }) {
  const { me, t, isFollowing, follow, requireAuth } = useSession();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  if (username === me?.username) return null;
  const on = isFollowing(username);
  return (
    <button
      disabled={busy}
      onClick={async (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (!requireAuth()) return;
        setBusy(true);
        try {
          await follow(username, !on);
        } catch (err) {
          toast({ tone: "error", title: t.err(err) });
        } finally {
          setBusy(false);
        }
      }}
      className={cn(
        "btn h-8 shrink-0 rounded-full px-4 text-[13px] font-semibold",
        on ? "border-line-strong text-strong hover:border-bear/50 hover:bg-bear/10 hover:text-bear" : "border-strong bg-strong text-canvas hover:border-soft hover:bg-soft hover:text-canvas",
        className,
      )}
      aria-pressed={on}
      aria-label={on ? t("common.unfollow") : t("common.follow")}
      title={on ? t("common.unfollow") : t("common.follow")}
    >
      {on ? t("common.followingBtn") : t("common.follow")}
    </button>
  );
}
