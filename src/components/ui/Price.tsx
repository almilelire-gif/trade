"use client";
// Precio con "flash" verde/rojo de 600ms cuando cambia en tiempo real.
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { formatPct, formatPrice } from "@/lib/format";

export function FlashPrice({ value, decimals, className, prefix = "" }: { value: number; decimals?: number; className?: string; prefix?: string }) {
  const prev = useRef(value);
  const [flash, setFlash] = useState<{ dir: "up" | "down"; key: number } | null>(null);
  useEffect(() => {
    if (value !== prev.current && Number.isFinite(prev.current)) {
      setFlash({ dir: value > prev.current ? "up" : "down", key: Date.now() });
    }
    prev.current = value;
  }, [value]);
  return (
    <span
      key={flash?.key}
      className={cn("num rounded-sm px-0.5 -mx-0.5", flash?.dir === "up" && "animate-flash-up", flash?.dir === "down" && "animate-flash-down", className)}
    >
      {prefix}
      {formatPrice(value, decimals)}
    </span>
  );
}

export function Change({ value, className, digits = 2, arrow = false }: { value: number; className?: string; digits?: number; arrow?: boolean }) {
  const color = value > 0.005 ? "text-bull" : value < -0.005 ? "text-bear" : "text-muted";
  return (
    <span className={cn("num", color, className)}>
      {arrow && (value > 0.005 ? "▲ " : value < -0.005 ? "▼ " : "")}
      {formatPct(value, digits)}
    </span>
  );
}
