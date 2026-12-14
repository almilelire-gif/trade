import { cn } from "@/lib/utils";

/** Símbolo de Inversum: estrella de cuatro puntas, recta y estilizada. */
export function BrandMark({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={cn("shrink-0", className)} aria-hidden>
      <path
        fill="currentColor"
        d="M50 8C50.84 46.72 55.28 51.16 67 52C55.28 52.84 50.84 57.28 50 96C49.16 57.28 44.72 52.84 33 52C44.72 51.16 49.16 46.72 50 8Z"
      />
    </svg>
  );
}

/** Logotipo de texto: la estrella hace de «I» en INVERSUM. */
export function BrandLogo({ className, size = 17 }: { className?: string; size?: number }) {
  const h = size * 1.42;
  return (
    <span
      className={cn("inline-flex items-center leading-none text-[#D3D6DB]", className)}
      style={{ fontFamily: "var(--font-brand)", fontWeight: 500, fontSize: size, letterSpacing: "0.26em" }}
    >
      <svg viewBox="0 0 40 100" width={h * 0.4} height={h} className="block shrink-0" aria-hidden>
        <path
          fill="currentColor"
          d="M20 2C20.77 45.16 24.84 49.23 35 50C24.84 50.77 20.77 54.84 20 98C19.23 54.84 15.16 50.77 5 50C15.16 49.23 19.23 45.16 20 2Z"
        />
      </svg>
      <span style={{ marginLeft: "0.1em", marginRight: "-0.26em", transform: "translateY(-0.06em)" }} aria-hidden>
        NVERSUM
      </span>
      <span className="sr-only">Inversum</span>
    </span>
  );
}
