import { Heart, LayoutGrid, Newspaper, Sparkles, Users, type LucideIcon } from "lucide-react";
import type { ChipTone } from "@/components/ui/IconChip";

export interface NavItem {
  href: string;
  label: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  tone: ChipTone;
}

export const NAV: NavItem[] = [
  { href: "/", label: "Resumen", title: "¿Qué está pasando ahora?", subtitle: "Lo importante del mercado en un vistazo", icon: Sparkles, tone: "blue" },
  { href: "/heatmap", label: "Mercado", title: "Mapa de mercado", subtitle: "Tamaño = importancia en el mercado · Color = subida o bajada", icon: LayoutGrid, tone: "emerald" },
  { href: "/feed", label: "Noticias", title: "Noticias en vivo", subtitle: "Titulares y conversación social, clasificados automáticamente", icon: Newspaper, tone: "orange" },
  { href: "/social", label: "Inversores", title: "Trades de la comunidad", subtitle: "Ideas publicadas con precio de entrada verificado · Carteras simuladas", icon: Users, tone: "violet" },
  { href: "/watchlist", label: "Favoritos", title: "Mis favoritos", subtitle: "Tus activos, tus alertas de precio y tu cartera simulada", icon: Heart, tone: "pink" },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
