"use client";
import { cn } from "@/lib/utils";

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  size = "sm",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: NoInfer<T>; label: React.ReactNode; title?: string }[];
  className?: string;
  size?: "xs" | "sm";
}) {
  return (
    <div role="tablist" className={cn("inline-flex shrink-0 items-center rounded-md border border-line bg-canvas p-0.5", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-[5px] font-medium transition-colors",
            size === "xs" ? "h-6 px-2 text-[11px]" : "h-7 px-2.5 text-xs",
            value === o.value ? "bg-elevated text-fg shadow-sm ring-1 ring-line-strong" : "text-dim hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
