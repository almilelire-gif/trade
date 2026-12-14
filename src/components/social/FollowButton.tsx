"use client";
import { UserCheck, UserPlus } from "lucide-react";
import { useUser } from "@/components/providers/UserState";
import { cn } from "@/lib/utils";

export function FollowButton({ username, className }: { username: string; className?: string }) {
  const { isFollowing, toggleFollow, handle } = useUser();
  if (username === handle) return null;
  const on = isFollowing(username);
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        toggleFollow(username);
      }}
      className={cn("btn h-8 shrink-0 px-3 text-xs", on ? "border-brand/40 text-blue-400" : "", className)}
      aria-pressed={on}
      aria-label={on ? "Dejar de seguir" : "Seguir"}
      title={on ? "Dejar de seguir" : "Seguir"}
    >
      {on ? <UserCheck className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
      <span className="hidden sm:inline">{on ? "Siguiendo" : "Seguir"}</span>
    </button>
  );
}
