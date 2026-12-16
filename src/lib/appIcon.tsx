// Icono de la app (pantalla de inicio de iOS/Android y PWA): estrella de Inversum
// sobre fondo grafito, a sangre (iOS redondea las esquinas por su cuenta).
import { ImageResponse } from "next/og";

export function appIconResponse(size: number, { maskable = false }: { maskable?: boolean } = {}) {
  // En iconos "maskable" Android recorta un círculo: la estrella va más pequeña.
  const star = Math.round(size * (maskable ? 0.56 : 0.72));
  return new ImageResponse(
    (
      <div
        style={{
          width: size,
          height: size,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 50% 50%, #22314F 0%, #141925 45%, #0F1116 80%)",
        }}
      >
        <svg viewBox="0 0 100 100" width={star} height={star}>
          <path
            fill="#E6E8EC"
            d="M50 4C50.9 45.4 54.6 49.1 70 50C54.6 50.9 50.9 54.6 50 96C49.1 54.6 45.4 50.9 30 50C45.4 49.1 49.1 45.4 50 4Z"
          />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
