import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconChip, type ChipTone } from "./IconChip";

/** Cabecera de página: icono de sección + título + subtítulo de una línea. */
export function PageHeader({ icon, tone, title, subtitle, right, className }: { icon: LucideIcon; tone: ChipTone; title: string; subtitle: string; right?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-6 flex flex-wrap items-center justify-between gap-4", className)}>
      <div className="flex min-w-0 items-center gap-3.5">
        <IconChip icon={icon} tone={tone} size={44} className="rounded-xl" />
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-fg md:text-2xl">{title}</h1>
          <p className="mt-0.5 text-sm text-muted">{subtitle}</p>
        </div>
      </div>
      {right}
    </div>
  );
}

/** Título de bloque con subtítulo explicativo y acciones a la derecha. */
export function SectionHeader({ icon, tone, title, subtitle, right, className }: { icon?: LucideIcon; tone?: ChipTone; title: string; subtitle?: string; right?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("panel-header", className)}>
      <div className="flex min-w-0 items-center gap-3">
        {icon && <IconChip icon={icon} tone={tone ?? "blue"} size={32} />}
        <div className="min-w-0">
          <h2 className="panel-title">{title}</h2>
          {subtitle && <p className="panel-subtitle">{subtitle}</p>}
        </div>
      </div>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}
