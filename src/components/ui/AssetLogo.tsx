"use client";
// Logo universal de activo: acciones (Parqet → favicon de Google), criptos
// (CoinGecko → CoinCap → repositorio público de iconos) e índices/macro (glifo).
// Si todo falla, iniciales sobre fondo neutro: nunca un icono roto.
//
// Forma: los logos de empresa son cuadrados (muchos traen su propio fondo), así
// que se muestran a sangre en un cuadrado de esquinas suaves, sin marco ni relleno
// blanco alrededor. Los de cripto ya son circulares y se muestran tal cual.
import { useLayoutEffect, useRef, useState } from "react";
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

// Estado compartido entre todas las instancias (vive mientras dure la pestaña):
//  · failed: URLs que fallaron, no se vuelven a intentar.
//  · good: la URL que ya cargó bien para cada símbolo. Se reutiliza siempre, así un
//    logo no cambia de fuente (ni vuelve a hacer el fundido) al refrescarse los datos
//    o al volver a montarse la lista. Esto evita el parpadeo.
const failed = new Set<string>();
const good = new Map<string, string>();

function pickSource(symbol: string): string | undefined {
  const known = good.get(symbol);
  if (known) return known;
  return logoSources(symbol).find((u) => !failed.has(u));
}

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
  // La fuente se elige una vez al montar y solo cambia si falla: que lleguen datos
  // nuevos (p. ej. el logo oficial de CoinGecko) no provoca un cambio de imagen.
  const [src, setSrc] = useState(() => (Glyph ? undefined : pickSource(symbol)));
  // Si la imagen ya cargó antes (otra instancia o un montaje anterior) se muestra al
  // instante, sin iniciales ni fundido.
  const [known] = useState(() => !!src && good.get(symbol) === src);
  const [loaded, setLoaded] = useState(known);
  const imgRef = useRef<HTMLImageElement>(null);
  const isCrypto = def?.assetClass === "crypto";
  const round = (shape ?? (isCrypto ? "full" : "md")) === "full";

  const ok = (url: string | undefined) => {
    if (!url) return;
    good.set(symbol, url);
    setLoaded(true);
  };
  const fail = (url: string | undefined) => {
    if (!url) return;
    failed.add(url);
    if (good.get(symbol) === url) good.delete(symbol);
    setLoaded(false);
    setSrc(pickSource(symbol));
  };

  // Errores/cargas ocurridos antes de hidratar no disparan onLoad/onError: los
  // detectamos antes de pintar para no mostrar un fotograma de iniciales.
  useLayoutEffect(() => {
    const img = imgRef.current;
    if (!img || !img.complete) return;
    if (img.naturalWidth === 0) fail(src);
    else ok(src);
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
          loading={known ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={(e) => (e.currentTarget.naturalWidth > 1 ? ok(src) : fail(src))}
          onError={() => fail(src)}
          className={cn("absolute inset-0 h-full w-full", !known && "transition-opacity duration-200", isCrypto ? "object-contain" : "object-cover", loaded ? "opacity-100" : "opacity-0")}
        />
      )}
    </span>
  );
}
