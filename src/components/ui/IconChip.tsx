import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ChipTone = "blue" | "emerald" | "orange" | "violet" | "pink" | "amber" | "red" | "slate";

export const CHIP_TONES: Record<ChipTone, string> = {
  blue: "bg-blue-500/10 text-blue-400",
  emerald: "bg-emerald-500/10 text-emerald-400",
  orange: "bg-orange-500/10 text-orange-400",
  violet: "bg-violet-500/10 text-violet-400",
  pink: "bg-pink-500/10 text-pink-400",
  amber: "bg-amber-500/10 text-amber-400",
  red: "bg-red-500/10 text-red-400",
  slate: "bg-slate-500/10 text-slate-300",
};

/** Icono de sección sobre fondo teñido. */
export function IconChip({ icon: Icon, tone = "blue", size = 32, className }: { icon: LucideIcon; tone?: ChipTone; size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-lg", CHIP_TONES[tone], className)} style={{ width: size, height: size }}>
      <Icon style={{ width: size * 0.5, height: size * 0.5 }} />
    </span>
  );
}
