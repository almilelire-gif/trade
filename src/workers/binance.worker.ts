/// <reference lib="webworker" />
// Web Worker: mantiene el WebSocket de Binance FUERA del hilo principal.
//  · Agrupa los mensajes y los entrega en lotes (1/s) para no saturar React.
//  · Reconexión automática con backoff exponencial + jitter.
//  · Watchdog de silencio: si no llega nada en 20s, recicla la conexión.

type Msg = { type: "start"; symbols: string[] } | { type: "stop" };

interface MiniTicker {
  s: string; // símbolo
  c: string; // último
  o: string; // apertura 24h
  q: string; // volumen en quote (USDT)
  E: number; // event time
}

const HOSTS = ["wss://data-stream.binance.vision", "wss://stream.binance.com:9443"];
const FLUSH_MS = 1000;
const SILENCE_MS = 20_000;

let ws: WebSocket | null = null;
let symbols: string[] = [];
let attempt = 0;
let hostIdx = 0;
let lastMessage = 0;
let stopped = false;
const pending = new Map<string, { price: number; change1d: number; volume: number; ts: number }>();
let flushTimer: ReturnType<typeof setInterval> | null = null;
let watchdog: ReturnType<typeof setInterval> | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

function post(data: unknown) {
  (self as unknown as DedicatedWorkerGlobalScope).postMessage(data);
}

function sendStatus(s: "connecting" | "live" | "reconnecting" | "offline", detail?: string) {
  post({ type: "status", status: s, detail });
}

function connect() {
  if (stopped || !symbols.length) return;
  const streams = symbols.map((s) => `${s.toLowerCase()}@miniTicker`).join("/");
  const url = `${HOSTS[hostIdx % HOSTS.length]}/stream?streams=${streams}`;
  sendStatus(attempt ? "reconnecting" : "connecting");
  try {
    ws = new WebSocket(url);
  } catch {
    scheduleReconnect();
    return;
  }
  ws.onopen = () => {
    attempt = 0;
    lastMessage = Date.now();
    sendStatus("live");
  };
  ws.onmessage = (ev) => {
    lastMessage = Date.now();
    try {
      const msg = JSON.parse(ev.data as string) as { data?: MiniTicker };
      const t = msg.data;
      if (!t?.s) return;
      const price = Number(t.c);
      const open = Number(t.o);
      pending.set(t.s, { price, change1d: open ? (price / open - 1) * 100 : 0, volume: Number(t.q), ts: t.E });
    } catch {
      /* mensaje malformado: se ignora */
    }
  };
  ws.onclose = () => scheduleReconnect();
  ws.onerror = () => {
    try {
      ws?.close();
    } catch {
      /* noop */
    }
  };
}

function scheduleReconnect() {
  if (stopped) return;
  ws = null;
  attempt++;
  if (attempt % 3 === 0) hostIdx++; // alterna de host tras varios fallos
  const delay = Math.min(30_000, 1000 * 2 ** Math.min(attempt, 5)) * (0.7 + Math.random() * 0.6);
  sendStatus(attempt > 6 ? "offline" : "reconnecting", `reintento en ${Math.round(delay / 1000)}s`);
  if (reconnectTimer) clearTimeout(reconnectTimer);
  reconnectTimer = setTimeout(connect, delay);
}

function start(list: string[]) {
  stopped = false;
  symbols = list;
  connect();
  flushTimer ??= setInterval(() => {
    if (!pending.size) return;
    post({ type: "ticks", ticks: Object.fromEntries(pending) });
    pending.clear();
  }, FLUSH_MS);
  watchdog ??= setInterval(() => {
    if (ws && ws.readyState === WebSocket.OPEN && Date.now() - lastMessage > SILENCE_MS) {
      sendStatus("reconnecting", "silencio detectado");
      ws.close();
    }
  }, 5000);
}

self.onmessage = (e: MessageEvent<Msg>) => {
  if (e.data.type === "start") start(e.data.symbols);
  if (e.data.type === "stop") {
    stopped = true;
    ws?.close();
  }
};
export {};
