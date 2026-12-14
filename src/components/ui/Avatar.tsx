import { initialsOf } from "@/lib/logos";
import { cn } from "@/lib/utils";

/**
 * Avatar sobrio: iniciales sobre fondo grafito, esquinas suaves.
 * `color` se conserva en la API (lo guarda cada perfil) pero ya no tiñe el avatar.
 */
export function Avatar({ name, size = 28, className }: { name: string; color?: string; size?: number; className?: string; plain?: boolean }) {
  const seed = name.replace(/^@/, "");
  return (
    <span
      className={cn("inline-flex shrink-0 select-none items-center justify-center bg-hover font-semibold text-fg", className)}
      style={{ width: size, height: size, fontSize: Math.max(9, size * 0.36), borderRadius: Math.max(3, Math.round(size * 0.14)) }}
      aria-hidden
    >
      {initialsOf(seed)}
    </span>
  );
}
