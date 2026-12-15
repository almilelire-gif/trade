// Autenticación propia, sin servicios externos:
//  · Contraseñas con scrypt (sal aleatoria por usuario).
//  · Sesión en cookie httpOnly firmada con HMAC-SHA256 (válida 30 días).
// El secreto sale de AUTH_SECRET; si no existe se deriva de DATABASE_URL (estable
// entre instancias y nunca público). Sin ninguno de los dos, se genera uno por
// proceso: las sesiones duran lo que dure la instancia (modo demo en memoria).
import "server-only";
import { createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "inv_session";
const MAX_AGE = 30 * 86_400; // segundos
const N = 16_384;

function scrypt(password: string, salt: Buffer, n: number): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(password.normalize("NFKC"), salt, 64, { N: n, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, N);
  return `scrypt$${N}$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  if (!stored) return false;
  const [algo, n, salt, hash] = stored.split("$");
  if (algo !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const key = await scrypt(password, Buffer.from(salt, "base64url"), Number(n) || N);
  return key.length === expected.length && timingSafeEqual(key, expected);
}

const g = globalThis as unknown as { __invSecret?: Buffer };
function secret(): Buffer {
  if (g.__invSecret) return g.__invSecret;
  const fromEnv = process.env.AUTH_SECRET;
  const db = process.env.DATABASE_URL;
  g.__invSecret = fromEnv && fromEnv.length >= 16
    ? createHash("sha256").update(fromEnv).digest()
    : db
      ? createHash("sha256").update(`inversum-session:${db}`).digest()
      : randomBytes(32);
  return g.__invSecret;
}

function sign(data: string) {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

interface Payload {
  u: string;
  exp: number;
}

export function createToken(username: string): string {
  const data = Buffer.from(JSON.stringify({ u: username, exp: Math.floor(Date.now() / 1000) + MAX_AGE } satisfies Payload)).toString("base64url");
  return `${data}.${sign(data)}`;
}

export function readToken(token: string | undefined | null): string | null {
  if (!token) return null;
  const [data, mac] = token.split(".");
  if (!data || !mac) return null;
  const expected = Buffer.from(sign(data));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const p = JSON.parse(Buffer.from(data, "base64url").toString()) as Payload;
    if (typeof p.u !== "string" || p.exp * 1000 < Date.now()) return null;
    return p.u;
  } catch {
    return null;
  }
}

/** Nombre de usuario de la sesión actual (sin comprobar que la cuenta siga existiendo). */
export async function sessionUsername(): Promise<string | null> {
  const jar = await cookies();
  return readToken(jar.get(COOKIE)?.value);
}

export async function setSession(username: string) {
  const jar = await cookies();
  jar.set(COOKIE, createToken(username), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}
