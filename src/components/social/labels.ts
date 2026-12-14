import type { TradeHorizon, TraderStyle } from "@/lib/types";
import { HORIZON_HUMAN, STYLE_HUMAN } from "@/lib/humanize";

export const STYLE_LABEL: Record<TraderStyle, string> = {
  DAY_TRADER: STYLE_HUMAN.DAY_TRADER.label,
  SWING: STYLE_HUMAN.SWING.label,
  VALUE: STYLE_HUMAN.VALUE.label,
  CRYPTO: STYLE_HUMAN.CRYPTO.label,
};

export const HORIZON_LABEL: Record<TradeHorizon, string> = {
  INTRADAY: `${HORIZON_HUMAN.INTRADAY.label} · horas`,
  SWING: `${HORIZON_HUMAN.SWING.label} · días/semanas`,
  LONG_TERM: `${HORIZON_HUMAN.LONG_TERM.label} · meses`,
};
