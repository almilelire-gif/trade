import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Pulse Terminal · Inteligencia de mercado", template: "%s · Pulse Terminal" },
  description:
    "Terminal gratuita de inteligencia de mercado: mapa de calor en vivo, radar de noticias y redes, y seguimiento de carteras públicas.",
};

export const viewport: Viewport = {
  themeColor: "#090A0F",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${mono.variable}`}>
      <body className="min-h-dvh bg-canvas font-sans text-fg antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
