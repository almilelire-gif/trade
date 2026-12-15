// Utilidades para route handlers.
import { NextResponse } from "next/server";

export function json<T>(data: T, init: { status?: number; sMaxAge?: number; swr?: number } = {}) {
  const { status = 200, sMaxAge, swr } = init;
  const headers: Record<string, string> = {};
  // Cache CDN de Vercel: protege los límites de las APIs gratuitas entre instancias.
  if (sMaxAge != null) headers["Cache-Control"] = `public, s-maxage=${sMaxAge}, stale-while-revalidate=${swr ?? sMaxAge * 6}`;
  else headers["Cache-Control"] = "no-store";
  return NextResponse.json(data, { status, headers });
}

export function error(message: string, status = 400) {
  return json({ error: message }, { status });
}

// Rate-limit muy simple por IP (en memoria, por instancia) para endpoints de escritura.
const g = globalThis as unknown as { __pulseRl?: Map<string, number[]> };
const hits: Map<string, number[]> = (g.__pulseRl ??= new Map());

export function rateLimited(req: Request, key: string, max = 10, windowMs = 60_000): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const k = `${key}:${ip}`;
  const now = Date.now();
  const arr = (hits.get(k) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(k, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}

export async function readJson<T>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

/** Convierte errores de la red social (código + estado) en respuestas JSON; el resto, en 500. */
export function apiError(err: unknown) {
  const e = err as { message?: string; status?: number; name?: string };
  if (err instanceof Error && typeof e.status === "number") return error(err.message, e.status);
  console.error("[api]", err);
  return error("server_error", 500);
}
