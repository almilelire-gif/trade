"use client";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Selector nativo (accesible y cómodo en móvil) con etiqueta delante. */
export function Select<T extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: NoInfer<T>; label: string }[];
  className?: string;
}) {
  return (
    <label className={cn("relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-canvas pl-3 pr-8 text-sm transition-colors focus-within:border-brand/60 hover:border-line-strong", className)}>
      <span className="text-dim">{label}:</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="cursor-pointer appearance-none bg-transparent font-medium text-fg focus:outline-none [&>option]:bg-surface"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-dim" />
    </label>
  );
}
