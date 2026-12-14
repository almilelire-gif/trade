import type { TradeHorizon, TraderStyle } from "@/lib/types";

export const STYLE_LABEL: Record<TraderStyle, string> = {
  DAY_TRADER: "Day Trader",
  SWING: "Swing",
  VALUE: "Value / Largo plazo",
  CRYPTO: "Cripto",
};

export const HORIZON_LABEL: Record<TradeHorizon, string> = {
  INTRADAY: "Intradía",
  SWING: "Swing",
  LONG_TERM: "Largo plazo",
};
