import type { MetadataRoute } from "next";

// Manifest de la web app: nombre e icono al instalarla en la pantalla de inicio.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Inversum",
    short_name: "Inversum",
    description: "La red social de los inversores: ideas, operaciones, noticias y mercado en vivo.",
    start_url: "/",
    display: "standalone",
    background_color: "#0F1116",
    theme_color: "#0F1116",
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png" },
      { src: "/pwa-icon/512-maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
