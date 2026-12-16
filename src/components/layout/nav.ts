import { Bookmark, Home, LayoutGrid, MessagesSquare, Newspaper, Users, type LucideIcon } from "lucide-react";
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
  /** Aparece en la barra inferior del móvil (la lateral de escritorio las muestra todas). */
  mobile?: boolean;
}

export const NAV: NavItem[] = [
  { href: "/", key: "nav.home", hint: "page.homeSubtitle", icon: Home, tone: "blue", mobile: true },
  { href: "/heatmap", key: "nav.market", hint: "page.marketSubtitle", icon: LayoutGrid, tone: "emerald", mobile: true },
  { href: "/feed", key: "nav.news", hint: "page.newsSubtitle", icon: Newspaper, tone: "orange", mobile: true },
  { href: "/social", key: "nav.investors", hint: "page.investorsSubtitle", icon: Users, tone: "violet" },
  { href: "/messages", key: "nav.messages", hint: "dm.selectBody", icon: MessagesSquare, tone: "blue", mobile: true },
  { href: "/watchlist", key: "nav.watchlist", hint: "page.watchlistSubtitle", icon: Bookmark, tone: "pink" },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
