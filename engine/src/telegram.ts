// Avisos al administrador por Telegram (fase 1: salud del sistema).
import { config } from "./config";
import { log } from "./log";

let chain: Promise<unknown> = Promise.resolve();

export function telegramEnabled() {
  return Boolean(config.telegramToken && config.telegramChatId);
}

/** Envía un mensaje al chat del administrador. Nunca lanza: un fallo de Telegram no debe parar el motor. */
export function notifyAdmin(text: string) {
  if (!telegramEnabled()) return Promise.resolve();
  chain = chain.then(async () => {
    try {
      const res = await fetch(`https://api.telegram.org/bot${config.telegramToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: config.telegramChatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) log.warn("telegram: envío rechazado", { status: res.status });
    } catch (err) {
      log.warn("telegram: error de red", { err: (err as Error).message });
    }
    await new Promise((r) => setTimeout(r, 1100)); // máx. ~1 mensaje/s
  });
  return chain;
}

export function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
