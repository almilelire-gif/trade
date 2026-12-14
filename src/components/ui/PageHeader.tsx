import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChipTone } from "./IconChip";

/** Cabecera de página: título + subtítulo en la misma línea, sin adornos. */
export function PageHeader({ title, subtitle, right, className }: { icon?: LucideIcon; tone?: ChipTone; title: string; subtitle: string; right?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-3", className)}>
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3.5 gap-y-1">
        <h1 className="text-xl font-semibold text-strong">{title}</h1>
        <p className="text-[13px] text-dim">{subtitle}</p>
      </div>
      {right}
    </div>
  );
}

/** Título de bloque con subtítulo explicativo y acciones a la derecha. */
export function SectionHeader({ title, subtitle, right, className }: { icon?: LucideIcon; tone?: ChipTone; title: string; subtitle?: string; right?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("panel-header", className)}>
      <div className="min-w-0">
        <h2 className="panel-title">{title}</h2>
        {subtitle && <p className="panel-subtitle">{subtitle}</p>}
      </div>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}
