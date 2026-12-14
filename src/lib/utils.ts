import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<Response> {
  const { timeoutMs = 5000, ...rest } = init;
  return fetch(url, {
    ...rest,
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; PulseTerminal/0.1; +https://github.com)",
      Accept: "application/json, text/xml, application/rss+xml, */*",
      ...(rest.headers ?? {}),
    },
  });
}

export function isDemoMode() {
  return process.env.DEMO_MODE === "true";
}
