"use client";
// Precio con "flash" verde/rojo de 600ms cuando cambia en tiempo real.
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { formatPct, formatPrice } from "@/lib/format";
import { useMoney } from "@/hooks/useMoney";

/** Precio con destello. Con `symbol`, respeta la moneda de referencia elegida en Ajustes. */
export function FlashPrice({ value, decimals, className, prefix = "", symbol }: { value: number; decimals?: number; className?: string; prefix?: string; symbol?: string }) {
  const money = useMoney();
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
      {symbol ? money.fmt(value, symbol, decimals) : formatPrice(value, decimals)}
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
