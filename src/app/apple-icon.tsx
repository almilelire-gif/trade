import { appIconResponse } from "@/lib/appIcon";

// Icono al añadir la web a la pantalla de inicio en iPhone/iPad (apple-touch-icon).
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return appIconResponse(180);
}
