"use client";
// Logo universal de activo: acciones (Parqet → favicon de Google), criptos
// (CoinGecko → CoinCap → repositorio público de iconos) e índices/macro (glifo).
// Si todo falla, iniciales sobre fondo neutro: nunca un icono roto.
//
// Forma: los logos de empresa son cuadrados (muchos traen su propio fondo), así
// que se muestran a sangre en un cuadrado de esquinas suaves, sin marco ni relleno
// blanco alrededor. Los de cripto ya son circulares y se muestran tal cual.
import { useEffect, useRef, useState } from "react";
import { Activity, Building2, Coins, Cpu, DollarSign, Droplet, Euro, Landmark, TrendingUp, type LucideIcon } from "lucide-react";
import { ASSET_MAP } from "@/lib/assets";
import { initialsOf, logoSources } from "@/lib/logos";
import { cn } from "@/lib/utils";

const MACRO_GLYPH: Partial<Record<string, LucideIcon>> = {
  SPX: TrendingUp,
  NDX: Cpu,
  DJI: Building2,
  VIX: Activity,
  GOLD: Coins,
  OIL: Droplet,
  EURUSD: Euro,
  DXY: DollarSign,
  US10Y: Landmark,
};

// URLs que ya fallaron en esta sesión: no se vuelven a intentar.
const failed = new Set<string>();

interface Props {
  symbol: string;
  name?: string;
  size?: number;
  className?: string;
  /** Forzar círculo ("full") o cuadrado ("md"). Por defecto: círculo solo para cripto. */
  shape?: "full" | "md";
  /** Sobre un fondo de color (mapa de calor): el respaldo usa un velo oscuro en vez de gris. */
  onColor?: boolean;
}

export function AssetLogo(props: Props) {
  return <AssetLogoInner key={props.symbol} {...props} />;
}

function AssetLogoInner({ symbol, name, size = 28, className, shape, onColor = false }: Props) {
  const def = ASSET_MAP[symbol];
  const label = name ?? def?.name ?? symbol;
  const Glyph = MACRO_GLYPH[symbol];
  const [, force] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const src = Glyph ? undefined : logoSources(symbol).find((u) => !failed.has(u));
  const isCrypto = def?.assetClass === "crypto";
  const round = (shape ?? (isCrypto ? "full" : "md")) === "full";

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

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden font-semibold",
        loaded ? (isCrypto ? "bg-transparent" : "bg-white") : onColor ? "bg-black/25 text-white" : "bg-hover text-fg",
        round ? "rounded-full" : "",
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(8, size * 0.36), borderRadius: round ? undefined : Math.max(3, Math.round(size * 0.18)) }}
      title={label}
      aria-hidden
    >
      {Glyph ? (
        <Glyph className={onColor ? "text-white/90" : "text-muted"} style={{ width: size * 0.55, height: size * 0.55 }} strokeWidth={1.8} />
      ) : (
        !loaded && <span className="leading-none">{initialsOf(isCrypto ? symbol : label)}</span>
      )}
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
          className={cn("absolute inset-0 h-full w-full transition-opacity duration-200", isCrypto ? "object-contain" : "object-cover", loaded ? "opacity-100" : "opacity-0")}
        />
      )}
    </span>
  );
}
