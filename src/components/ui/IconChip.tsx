import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ChipTone = "blue" | "emerald" | "orange" | "violet" | "pink" | "amber" | "red" | "slate";

/** Icono sobre fondo neutro (sin tintes de color: la información la dan los datos). */
export function IconChip({ icon: Icon, size = 32, className }: { icon: LucideIcon; tone?: ChipTone; size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-md bg-hover text-muted", className)} style={{ width: size, height: size }}>
      <Icon style={{ width: size * 0.5, height: size * 0.5 }} strokeWidth={1.8} />
    </span>
  );
}
