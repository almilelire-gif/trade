// Validación compartida de formularios de cuenta (los mensajes son códigos que traduce el cliente).
import { USERNAME_RE } from "@/services/store";

export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;

export function validateSignup(b: { username?: unknown; displayName?: unknown; email?: unknown; password?: unknown }) {
  const username = typeof b.username === "string" ? b.username.trim().toLowerCase() : "";
  const displayName = typeof b.displayName === "string" ? b.displayName.trim().slice(0, 40) : "";
  const email = typeof b.email === "string" && b.email.trim() ? b.email.trim().toLowerCase() : null;
  const password = typeof b.password === "string" ? b.password : "";
  if (!USERNAME_RE.test(username)) return { error: "invalid_username" } as const;
  if (email && !EMAIL_RE.test(email)) return { error: "invalid_email" } as const;
  if (password.length < 8 || password.length > 200) return { error: "weak_password" } as const;
  return { username, displayName: displayName || username, email, password } as const;
}
