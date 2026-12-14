import { cn } from "@/lib/utils";

export function Avatar({ name, color, size = 28, className }: { name: string; color: string; size?: number; className?: string }) {
  const initials = name
    .replace(/[_@]/g, " ")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <span
      className={cn("inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white", className)}
      style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, ${color}, ${color}99)` }}
      aria-hidden
    >
      {initials || "?"}
    </span>
  );
}
