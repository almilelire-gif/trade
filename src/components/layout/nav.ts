import { Heart, Home, LayoutGrid, MessagesSquare, Newspaper, Users, type LucideIcon } from "lucide-react";
import type { ChipTone } from "@/components/ui/IconChip";
import type { TKey } from "@/lib/i18n";

export interface NavItem {
  href: string;
  /** Clave de traducción del nombre en la navegación. */
  key: TKey;
  /** Clave del subtítulo (buscador de comandos). */
  hint: TKey;
  icon: LucideIcon;
  tone: ChipTone;
  /** Dónde aparece: barra superior (desktop) y/o barra inferior (móvil). */
  top?: boolean;
  mobile?: boolean;
}

export const NAV: NavItem[] = [
  { href: "/", key: "nav.home", hint: "page.homeSubtitle", icon: Home, tone: "blue", top: true, mobile: true },
  { href: "/heatmap", key: "nav.market", hint: "page.marketSubtitle", icon: LayoutGrid, tone: "emerald", top: true, mobile: true },
  { href: "/feed", key: "nav.news", hint: "page.newsSubtitle", icon: Newspaper, tone: "orange", top: true, mobile: true },
  { href: "/social", key: "nav.investors", hint: "page.investorsSubtitle", icon: Users, tone: "violet", top: true },
  { href: "/messages", key: "nav.messages", hint: "dm.selectBody", icon: MessagesSquare, tone: "blue", mobile: true },
  { href: "/watchlist", key: "nav.watchlist", hint: "page.watchlistSubtitle", icon: Heart, tone: "pink", top: true },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
