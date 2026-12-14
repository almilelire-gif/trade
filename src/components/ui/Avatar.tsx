"use client";
// Avatar único por usuario: ilustración de DiceBear (SVG, gratuita) generada a partir
// del nombre de usuario, con iniciales sobre degradado como respaldo.
import { useState } from "react";
import { initialsOf } from "@/lib/logos";
import { cn } from "@/lib/utils";

function lighten(hex: string, amount = 0.55) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "dbeafe";
  const n = parseInt(m[1], 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => mix(c).toString(16).padStart(2, "0")).join("");
}

const failed = new Set<string>();

export function Avatar({ name, color, size = 28, className, plain = false }: { name: string; color: string; size?: number; className?: string; plain?: boolean }) {
  const seed = name.replace(/^@/, "");
  const src = `https://api.dicebear.com/9.x/notionists-neutral/svg?seed=${encodeURIComponent(seed)}&backgroundColor=${lighten(color)}`;
  const [loaded, setLoaded] = useState(false);
  const [, force] = useState(0);
  const showImg = !plain && !failed.has(src);
  return (
    <span
      className={cn("relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full font-semibold text-white", className)}
      style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, ${color}, ${color}99)` }}
      aria-hidden
    >
      {initialsOf(seed)}
      {showImg && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => {
            failed.add(src);
            force((n) => n + 1);
          }}
          className={cn("absolute inset-0 h-full w-full transition-opacity duration-200", loaded ? "opacity-100" : "opacity-0")}
        />
      )}
    </span>
  );
}
