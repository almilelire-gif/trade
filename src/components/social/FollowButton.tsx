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
      className={cn("btn h-7 px-2 text-[11px]", on ? "border-brand/40 text-[#60a5fa]" : "", className)}
      aria-pressed={on}
    >
      {on ? <UserCheck className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
      {on ? "Siguiendo" : "Seguir"}
    </button>
  );
}
