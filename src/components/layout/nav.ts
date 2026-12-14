import { LayoutDashboard, LayoutGrid, Radio, Users, Star, type LucideIcon } from "lucide-react";

export const NAV: { href: string; label: string; short: string; icon: LucideIcon }[] = [
  { href: "/", label: "Centro de Mando", short: "Mando", icon: LayoutDashboard },
  { href: "/heatmap", label: "Mapa de Calor", short: "Mapa", icon: LayoutGrid },
  { href: "/feed", label: "Radar Noticias & Social", short: "Radar", icon: Radio },
  { href: "/social", label: "Social Trades", short: "Social", icon: Users },
  { href: "/watchlist", label: "Watchlist & Alertas", short: "Watchlist", icon: Star },
];
