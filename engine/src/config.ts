// Configuración del motor, leída de variables de entorno (archivo engine/.env en el servidor).

function req(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === "") throw new Error(`Falta la variable de entorno ${name}`);
  return v;
}

export const config = {
  databaseUrl: req("DATABASE_URL", "postgres://inversum:inversum@127.0.0.1:5432/inversum"),
  /** Clave que Vercel debe enviar en Authorization: Bearer … */
  engineToken: req("ENGINE_TOKEN", "dev-token-solo-local"),
  port: Number(process.env.ENGINE_PORT ?? 8443),
  /** Si existen, se sirve HTTPS; si no (solo desarrollo), HTTP. */
  tlsCert: process.env.TLS_CERT ?? "",
  tlsKey: process.env.TLS_KEY ?? "",
  /** La SEC exige identificarse con un contacto en el User-Agent. */
  secContact: process.env.SEC_CONTACT ?? "",
  telegramToken: process.env.TELEGRAM_BOT_TOKEN ?? "",
  telegramChatId: process.env.TELEGRAM_CHAT_ID ?? "",
  /** Consultas simultáneas como máximo (todas las fuentes). */
  maxConcurrency: Number(process.env.MAX_CONCURRENCY ?? 8),
  /** Fallos seguidos antes de avisar de que una fuente está caída. */
  failureAlertThreshold: Number(process.env.FAILURE_ALERT_THRESHOLD ?? 5),
  /** Solo para pruebas: limitar la ingesta a estas fuentes (ids separados por comas). */
  onlySources: (process.env.ONLY_SOURCES ?? "").split(",").map((s) => s.trim()).filter(Boolean),
};

export const isProd = process.env.NODE_ENV === "production";
