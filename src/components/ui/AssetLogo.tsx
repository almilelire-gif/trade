"use client";
// Logo universal de activo: acciones (Parqet → favicon de Google), criptos
// (CoinGecko → CoinCap → repositorio público de iconos) e índices/macro (glifo).
// Si todo falla, avatar con 2 iniciales y degradado único: nunca un icono roto.
import { useEffect, useRef, useState } from "react";
import { Activity, Building2, Coins, Cpu, DollarSign, Droplet, Euro, Landmark, TrendingUp, type LucideIcon } from "lucide-react";
import { ASSET_MAP } from "@/lib/assets";
import { gradientFor, initialsOf, logoSources } from "@/lib/logos";
import { cn } from "@/lib/utils";

const MACRO_GLYPH: Record<string, { icon: LucideIcon; bg: string }> = {
  SPX: { icon: TrendingUp, bg: "linear-gradient(135deg,#2563eb,#1e3a8a)" },
  NDX: { icon: Cpu, bg: "linear-gradient(135deg,#7c3aed,#3b0764)" },
  DJI: { icon: Building2, bg: "linear-gradient(135deg,#0891b2,#164e63)" },
  VIX: { icon: Activity, bg: "linear-gradient(135deg,#e11d48,#4c0519)" },
  GOLD: { icon: Coins, bg: "linear-gradient(135deg,#eab308,#854d0e)" },
  OIL: { icon: Droplet, bg: "linear-gradient(135deg,#475569,#0f172a)" },
  EURUSD: { icon: Euro, bg: "linear-gradient(135deg,#2563eb,#172554)" },
  DXY: { icon: DollarSign, bg: "linear-gradient(135deg,#059669,#064e3b)" },
  US10Y: { icon: Landmark, bg: "linear-gradient(135deg,#64748b,#1e293b)" },
};

// URLs que ya fallaron en esta sesión: no se vuelven a intentar.
const failed = new Set<string>();

interface Props {
  symbol: string;
  name?: string;
  size?: number;
  className?: string;
  /** "full" (círculo) o "md" (cuadrado redondeado). */
  shape?: "full" | "md";
}

export function AssetLogo(props: Props) {
  return <AssetLogoInner key={props.symbol} {...props} />;
}

function AssetLogoInner({ symbol, name, size = 28, className, shape = "full" }: Props) {
  const def = ASSET_MAP[symbol];
  const label = name ?? def?.name ?? symbol;
  const glyph = MACRO_GLYPH[symbol];
  const [, force] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const src = glyph ? undefined : logoSources(symbol).find((u) => !failed.has(u));
  const isCrypto = def?.assetClass === "crypto";

  const fail = (url: string | undefined) => {
    if (!url) return;
    failed.add(url);
    setLoaded(false);
    force((n) => n + 1);
  };

  // Errores ocurridos antes de hidratar no disparan onError: los detectamos aquí.
  useEffect(() => {
    const img = imgRef.current;
    if (!img || !img.complete) return;
    if (img.naturalWidth === 0) fail(src);
    else setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  const Glyph = glyph?.icon;
  return (
    <span
      className={cn("relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden font-semibold text-white", shape === "full" ? "rounded-full" : "rounded-md", className)}
      style={{ width: size, height: size, background: glyph?.bg ?? gradientFor(symbol), fontSize: Math.max(8, size * 0.36) }}
      title={label}
      aria-hidden
    >
      {Glyph ? <Glyph style={{ width: size * 0.55, height: size * 0.55 }} strokeWidth={2.2} /> : <span className="leading-none tracking-tight">{initialsOf(isCrypto ? symbol : label)}</span>}
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={src}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={(e) => (e.currentTarget.naturalWidth > 1 ? setLoaded(true) : fail(src))}
          onError={() => fail(src)}
          className={cn("absolute inset-0 h-full w-full object-contain transition-opacity duration-200", isCrypto ? "bg-[#0f1117]" : "bg-white p-[12%]", loaded ? "opacity-100" : "opacity-0")}
        />
      )}
    </span>
  );
}
