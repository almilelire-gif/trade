// Escalas de color del mapa de calor.
// Divergente (rojo ↔ gris neutro ↔ verde) para variaciones; secuencial de un solo
// tono para magnitudes (volumen relativo, intensidad de noticias).

type RGB = [number, number, number];

const NEUTRAL: RGB = [42, 46, 57]; // #2A2E39
const BULL_STRONG: RGB = [8, 153, 129]; // #089981
const BEAR_STRONG: RGB = [242, 54, 69]; // #F23645

function mix(a: RGB, b: RGB, t: number): RGB {
  return [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;
}
const css = ([r, g, b]: RGB) => `rgb(${r}, ${g}, ${b})`;

/** pct: variación en %, range: % que satura el color. */
export function divergingColor(pct: number, range: number): string {
  const t = Math.max(-1, Math.min(1, pct / range));
  const m = Math.sqrt(Math.abs(t)); // más contraste en movimientos pequeños
  return css(mix(NEUTRAL, t >= 0 ? BULL_STRONG : BEAR_STRONG, m));
}

const SEQ_LOW: RGB = [35, 40, 54]; // #232836
const AMBER: RGB = [242, 161, 52]; // #F2A134
const BLUE: RGB = [43, 99, 232]; // #2B63E8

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
