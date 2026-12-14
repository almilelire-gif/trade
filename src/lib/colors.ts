// Escalas de color del mapa de calor.
// Divergente (rojo ↔ gris neutro ↔ verde) para variaciones; secuencial de un solo
// tono para magnitudes (volumen relativo, intensidad de noticias).

type RGB = [number, number, number];

const NEUTRAL: RGB = [38, 43, 58]; // #262B3A
const BULL_STRONG: RGB = [4, 120, 87]; // #047857
const BULL_MAX: RGB = [16, 185, 129]; // #10B981
const BEAR_STRONG: RGB = [185, 28, 28]; // #B91C1C
const BEAR_MAX: RGB = [239, 68, 68]; // #EF4444

function mix(a: RGB, b: RGB, t: number): RGB {
  return [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;
}
const css = ([r, g, b]: RGB) => `rgb(${r}, ${g}, ${b})`;

/** pct: variación en %, range: % que satura el color. */
export function divergingColor(pct: number, range: number): string {
  const t = Math.max(-1, Math.min(1, pct / range));
  const m = Math.sqrt(Math.abs(t)); // más contraste en movimientos pequeños
  if (t >= 0) return css(m < 0.75 ? mix(NEUTRAL, BULL_STRONG, m / 0.75) : mix(BULL_STRONG, BULL_MAX, (m - 0.75) / 0.25));
  return css(m < 0.75 ? mix(NEUTRAL, BEAR_STRONG, m / 0.75) : mix(BEAR_STRONG, BEAR_MAX, (m - 0.75) / 0.25));
}

const SEQ_LOW: RGB = [24, 27, 38]; // casi superficie
const AMBER: RGB = [217, 119, 6]; // #D97706
const BLUE: RGB = [37, 99, 235]; // #2563EB

/** Secuencial 0..1 → ámbar (volumen relativo). */
export function amberScale(t: number) {
  return css(mix(SEQ_LOW, AMBER, Math.max(0, Math.min(1, t))));
}
/** Secuencial 0..1 → azul (intensidad de noticias/menciones). */
export function blueScale(t: number) {
  return css(mix(SEQ_LOW, BLUE, Math.max(0, Math.min(1, t))));
}

/** Paleta categórica (orden fijo, validada para fondo oscuro). */
export const CATEGORICAL = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"];
