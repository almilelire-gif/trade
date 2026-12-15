// Conexión con el motor de noticias 24/7 (servidor propio en Oracle Cloud).
// Se activa solo si existen ENGINE_URL, ENGINE_TOKEN y ENGINE_CA en Vercel.
// La conexión va cifrada y solo se acepta el certificado propio del motor (ENGINE_CA).
import { Agent, fetch as undiciFetch } from "undici";
import type { FeedItem } from "@/lib/types";

const TIMEOUT_MS = 2500;

let agent: Agent | null = null;

function engineAgent(): Agent {
  if (!agent) {
    // Vercel puede guardar el certificado con saltos de línea reales o como "\n" literales.
    const ca = (process.env.ENGINE_CA ?? "").replace(/\\n/g, "\n").trim();
    agent = new Agent({ connect: { ca, timeout: TIMEOUT_MS }, keepAliveTimeout: 30_000 });
  }
  return agent;
}

export function engineConfigured() {
  return Boolean(process.env.ENGINE_URL && process.env.ENGINE_TOKEN && process.env.ENGINE_CA);
}

interface EngineNewsResponse {
  generatedAt: string;
  items: (FeedItem & { tier?: string; detectedAt?: string })[];
}

/** Noticias de las últimas 72 h detectadas por el motor. Lanza si el motor no responde a tiempo. */
export async function fetchEngineNews(limit = 300): Promise<FeedItem[]> {
  const base = process.env.ENGINE_URL!.replace(/\/$/, "");
  const res = await undiciFetch(`${base}/v1/news?limit=${limit}`, {
    headers: { Authorization: `Bearer ${process.env.ENGINE_TOKEN}` },
    dispatcher: engineAgent(),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`motor HTTP ${res.status}`);
  const data = (await res.json()) as EngineNewsResponse;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  return data.items.map(({ tier: _tier, ...it }) => ({ ...it, quality: "live" as const }));
}

/** Estado del motor para /api/health (sin datos sensibles). */
export async function engineHealth(): Promise<{ configured: boolean; ok?: boolean; sourcesOk?: number; sourcesFailing?: number; error?: string }> {
  if (!engineConfigured()) return { configured: false };
  try {
    const base = process.env.ENGINE_URL!.replace(/\/$/, "");
    const res = await undiciFetch(`${base}/health`, { dispatcher: engineAgent(), signal: AbortSignal.timeout(TIMEOUT_MS) });
    const j = (await res.json()) as { ok: boolean; sourcesOk: number; sourcesFailing: number };
    return { configured: true, ok: j.ok, sourcesOk: j.sourcesOk, sourcesFailing: j.sourcesFailing };
  } catch (err) {
    return { configured: true, ok: false, error: (err as Error).message };
  }
}
