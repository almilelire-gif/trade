// Formateadores numéricos. Todos los números se muestran en fuente mono tabular.

export function formatPrice(n: number | null | undefined, decimals?: number): string {
  if (n == null || !Number.isFinite(n)) return "—";
  const d =
    decimals ?? (Math.abs(n) >= 1000 ? 2 : Math.abs(n) >= 1 ? 2 : Math.abs(n) >= 0.01 ? 4 : 6);
  return n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
}

export function formatPct(n: number | null | undefined, digits = 2, withSign = true): string {
  if (n == null || !Number.isFinite(n)) return "—";
  const s = Math.abs(n).toFixed(digits);
  if (!withSign) return `${s}%`;
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}${s}%`;
}

export function formatCompact(n: number | null | undefined, prefix = "$"): string {
  if (n == null || !Number.isFinite(n)) return "—";
  const abs = Math.abs(n);
  const units: [number, string][] = [
    [1e12, "T"],
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"],
  ];
  for (const [v, u] of units) {
    if (abs >= v) return `${prefix}${(n / v).toFixed(abs / v >= 100 ? 0 : 1)}${u}`;
  }
  return `${prefix}${n.toFixed(0)}`;
}

export function formatMultiple(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return `${n.toFixed(2)}x`;
}

export function timeAgo(iso: string | number | Date, now = Date.now()): string {
  const t = typeof iso === "string" || typeof iso === "number" ? new Date(iso).getTime() : iso.getTime();
  const s = Math.max(0, Math.floor((now - t) / 1000));
  if (s < 45) return "ahora mismo";
  const m = Math.max(1, Math.round(s / 60));
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 30) return d === 1 ? "hace 1 día" : `hace ${d} días`;
  const mo = Math.floor(d / 30);
  return mo === 1 ? "hace 1 mes" : `hace ${mo} meses`;
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "2-digit" });
}

export function changeColor(n: number): string {
  if (n > 0.005) return "text-bull";
  if (n < -0.005) return "text-bear";
  return "text-muted";
}
