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
    <div role="tablist" className={cn("inline-flex shrink-0 items-center gap-0.5 rounded-md", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md font-medium transition-colors",
            size === "xs" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-xs",
            value === o.value ? "bg-hover text-strong" : "text-muted hover:text-strong",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
