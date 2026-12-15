// Convierte RSS/Atom en elementos brutos. Incluye el caso especial de las
// suspensiones de cotización de Nasdaq (campos propios ndaq:*).
import Parser from "rss-parser";

export interface ParsedEntry {
  title: string;
  summary: string;
  url: string;
  author?: string;
  publishedAt?: string;
  /** Clave estable alternativa cuando el elemento no tiene enlace propio. */
  key?: string;
  raw: Record<string, unknown>;
}

type Item = Parser.Item & Record<string, unknown>;

const parser: Parser<Record<string, unknown>, Item> = new Parser({
  timeout: 10_000,
  customFields: {
    item: [
      ["ndaq:IssueSymbol", "ndaqSymbol"],
      ["ndaq:IssueName", "ndaqName"],
      ["ndaq:ReasonCode", "ndaqReason"],
      ["ndaq:HaltDate", "ndaqHaltDate"],
      ["ndaq:HaltTime", "ndaqHaltTime"],
      ["ndaq:ResumptionDate", "ndaqResDate"],
      ["ndaq:ResumptionTradeTime", "ndaqResTime"],
      ["dc:creator", "creator"],
    ],
  },
});

const HALT_REASONS: Record<string, string> = {
  T1: "noticia pendiente",
  T2: "noticia publicada",
  T5: "pausa por volatilidad (±10 % en 5 min)",
  T6: "actividad extraordinaria",
  T8: "ETF",
  T12: "información solicitada por Nasdaq",
  H4: "incumplimiento de requisitos",
  H9: "registros no presentados",
  H10: "suspensión de la SEC",
  H11: "preocupación regulatoria",
  LUDP: "pausa por volatilidad (Limit Up-Limit Down)",
  LUDS: "pausa por volatilidad (Limit Up-Limit Down)",
  MWC1: "interruptor general de mercado (nivel 1)",
  MWC2: "interruptor general de mercado (nivel 2)",
  MWC3: "interruptor general de mercado (nivel 3)",
  IPO1: "salida a bolsa, aún sin cotizar",
  M: "pausa por volatilidad",
};

function str(v: unknown): string {
  if (typeof v === "string") return v.trim();
  if (v && typeof v === "object" && "_" in (v as Record<string, unknown>)) return String((v as Record<string, unknown>)._).trim();
  return "";
}

/** Fecha y hora de Nasdaq (Este de EE. UU.) a ISO, aproximando el horario de verano. */
function nyToIso(date: string, time: string): string | undefined {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date);
  if (!m || !time) return undefined;
  const [, mm, dd, yyyy] = m;
  const month = Number(mm);
  const offset = month >= 4 && month <= 10 ? "-04:00" : "-05:00";
  const d = new Date(`${yyyy}-${mm}-${dd}T${time.padStart(8, "0")}${offset}`);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

export async function parseFeed(xml: string, _sourceId?: string): Promise<ParsedEntry[]> {
  const feed = await parser.parseString(xml);
  const items = (feed.items ?? []) as Item[];

  // Feed de suspensiones de Nasdaq: se reconoce por sus campos propios.
  if (items.some((it) => str(it.ndaqHaltDate) || str(it.ndaqSymbol))) {
    return items.map((it) => {
      const symbol = str(it.ndaqSymbol) || str(it.title);
      const name = str(it.ndaqName);
      const code = str(it.ndaqReason);
      const reason = HALT_REASONS[code] ?? code;
      const resumed = str(it.ndaqResTime);
      const haltIso = nyToIso(str(it.ndaqHaltDate), str(it.ndaqHaltTime));
      const title = resumed
        ? `Reanuda la cotización: ${name || symbol} ($${symbol})`
        : `Suspendida la cotización de ${name || symbol} ($${symbol})${reason ? ` · ${reason}` : ""}`;
      return {
        title,
        summary: `Código ${code || "—"}${reason && reason !== code ? ` (${reason})` : ""}. Fuente: Nasdaq Trader.`,
        url: "https://www.nasdaqtrader.com/trader.aspx?id=TradeHalts",
        publishedAt: haltIso ?? it.isoDate,
        key: `halt:${symbol}:${str(it.ndaqHaltDate)}:${str(it.ndaqHaltTime)}:${resumed}`,
        raw: { symbol, name, code, haltDate: str(it.ndaqHaltDate), haltTime: str(it.ndaqHaltTime), resumed },
      };
    });
  }

  return items
    .map<ParsedEntry | null>((it) => {
      const url = (it.link ?? "").trim() || (typeof it.guid === "string" && /^https?:\/\//.test(it.guid) ? it.guid : "");
      const title = (it.title ?? "").trim();
      if (!url || !title) return null;
      return {
        title,
        summary: it.contentSnippet ?? it.summary ?? it.content ?? "",
        url,
        author: str(it.creator) || str((it as Record<string, unknown>).author) || undefined,
        publishedAt: it.isoDate ?? it.pubDate ?? undefined,
        raw: { guid: it.guid ?? null, categories: it.categories ?? [] },
      };
    })
    .filter((x): x is ParsedEntry => x !== null);
}
