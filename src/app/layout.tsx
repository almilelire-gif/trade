import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Manrope } from "next/font/google";
import { cookies } from "next/headers";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans", display: "swap" });
const brand = Manrope({ subsets: ["latin"], weight: ["500"], variable: "--font-brand", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Inversum · Mercados en un vistazo", template: "%s · Inversum" },
  description:
    "Lo importante del mercado en un vistazo: mapa de mercado en vivo, noticias clasificadas y operaciones de la comunidad con carteras simuladas.",
  applicationName: "Inversum",
  // Al añadirla a la pantalla de inicio de iOS: nombre «Inversum», pantalla completa
  // y barra de estado sobre el fondo oscuro de la app.
  appleWebApp: { capable: true, title: "Inversum", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  // Versiones antiguas de iOS solo reconocen la etiqueta con prefijo «apple».
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  themeColor: "#0F1116",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Idioma elegido por el usuario (cookie inv_lang): evita el parpadeo ES→EN al cargar.
  const lang = (await cookies()).get("inv_lang")?.value === "en" ? "en" : "es";
  return (
    <html lang={lang} className={`${sans.variable} ${mono.variable} ${brand.variable}`}>
      <body className="min-h-dvh bg-canvas font-sans text-fg antialiased">
        <AppProviders lang={lang}>{children}</AppProviders>
      </body>
    </html>
  );
}
