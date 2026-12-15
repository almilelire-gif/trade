"use client";
// Sesión, ajustes e idioma. La cuenta vive en el servidor (cookie httpOnly);
// sin sesión, los ajustes se guardan en el navegador.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DEFAULT_SETTINGS, sanitizeSettings, type Lang, type Me, type UserSettings } from "@/lib/social";
import { makeT, type T } from "@/lib/i18n";
import { registerAvatar } from "@/lib/avatars";

interface MeResponse {
  me: Me | null;
  unread: number;
  storage: "memory" | "postgres";
}

export type AuthMode = "login" | "signup";

export interface SignupInput {
  username: string;
  displayName: string;
  email?: string;
  password: string;
  lang: Lang;
}

interface Ctx {
  me: Me | null;
  ready: boolean;
  unread: number;
  storage: "memory" | "postgres" | null;
  settings: UserSettings;
  t: T;
  updateSettings(patch: Partial<UserSettings>): Promise<void>;
  updateProfile(patch: { displayName?: string; bio?: string; style?: string; avatarSeed?: string }): Promise<Me>;
  login(login: string, password: string): Promise<Me>;
  signup(input: SignupInput): Promise<Me>;
  demo(): Promise<Me>;
  logout(): Promise<void>;
  refresh(): void;
  isFollowing(username: string): boolean;
  follow(username: string, on: boolean): Promise<void>;
  /** true si hay sesión; si no, abre el diálogo de acceso y devuelve false. */
  requireAuth(): boolean;
  authMode: AuthMode | null;
  openAuth(mode?: AuthMode): void;
  closeAuth(): void;
}

const SessionCtx = createContext<Ctx | null>(null);
const LOCAL_KEY = "inv:settings:v1";

/** Petición JSON a la API; lanza Error(código) si falla. */
export async function api<R>(url: string, init: { method?: string; body?: unknown } = {}): Promise<R> {
  const res = await fetch(url, {
    method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
    headers: init.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as R & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `http_${res.status}`);
  return data;
}

function setLangCookie(lang: Lang) {
  document.cookie = `inv_lang=${lang}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.lang = lang;
}

export function SessionProvider({ children, initialLang = "es" }: { children: React.ReactNode; initialLang?: Lang }) {
  const qc = useQueryClient();
  const [local, setLocal] = useState<UserSettings>({ ...DEFAULT_SETTINGS, lang: initialLang });
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) setLocal((s) => sanitizeSettings(JSON.parse(raw), s));
    } catch {
      /* ajustes corruptos: valores por defecto */
    }
  }, []);

  const q = useQuery({
    queryKey: ["me"],
    queryFn: () => api<MeResponse>("/api/auth/me"),
    refetchInterval: 30_000,
    staleTime: 10_000,
  });
  const me = q.data?.me ?? null;
  if (me) registerAvatar(me.username, me.avatarSeed);
  const settings = me?.settings ?? local;
  const t = useMemo(() => makeT(settings.lang), [settings.lang]);

  useEffect(() => {
    setLangCookie(settings.lang);
  }, [settings.lang]);

  const setMe = useCallback(
    (next: Me | null) => {
      qc.setQueryData<MeResponse>(["me"], (old) => ({ unread: old?.unread ?? 0, storage: old?.storage ?? "memory", me: next }));
    },
    [qc],
  );

  const afterAuth = useCallback(
    (m: Me) => {
      setMe(m);
      setLocal(m.settings);
      void qc.invalidateQueries();
      return m;
    },
    [qc, setMe],
  );

  const value = useMemo<Ctx>(
    () => ({
      me,
      ready: !q.isLoading,
      unread: q.data?.unread ?? 0,
      storage: q.data?.storage ?? null,
      settings,
      t,
      async updateSettings(patch) {
        const next = { ...settings, ...patch };
        setLocal(next);
        try {
          localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
        } catch {
          /* cuota excedida */
        }
        if (me) {
          setMe({ ...me, settings: next });
          const r = await api<{ me: Me }>("/api/me", { method: "PATCH", body: { settings: patch } });
          setMe(r.me);
        }
      },
      async updateProfile(patch) {
        const r = await api<{ me: Me }>("/api/me", { method: "PATCH", body: patch });
        registerAvatar(r.me.username, r.me.avatarSeed);
        setMe(r.me);
        void qc.invalidateQueries({ queryKey: ["profile", r.me.username] });
        void qc.invalidateQueries({ queryKey: ["posts"] });
        return r.me;
      },
      async login(login, password) {
        const r = await api<{ me: Me }>("/api/auth/login", { body: { login, password } });
        return afterAuth(r.me);
      },
      async signup(input) {
        const r = await api<{ me: Me }>("/api/auth/register", { body: input });
        return afterAuth(r.me);
      },
      async demo() {
        const r = await api<{ me: Me }>("/api/auth/demo", { body: { lang: settings.lang } });
        return afterAuth(r.me);
      },
      async logout() {
        await api("/api/auth/logout", { body: {} });
        setMe(null);
        qc.removeQueries({ queryKey: ["dm"] });
        void qc.invalidateQueries();
      },
      refresh: () => void q.refetch(),
      isFollowing: (u) => !!me?.followingList.includes(u),
      async follow(username, on) {
        if (!me) return;
        const list = on ? Array.from(new Set([...me.followingList, username])) : me.followingList.filter((x) => x !== username);
        setMe({ ...me, followingList: list, following: list.length });
        try {
          await api(`/api/users/${encodeURIComponent(username)}/follow`, { body: { follow: on } });
        } catch (err) {
          setMe(me);
          throw err;
        } finally {
          void qc.invalidateQueries({ queryKey: ["profile"] });
          void qc.invalidateQueries({ queryKey: ["follows"] });
        }
      },
      requireAuth() {
        if (me) return true;
        setAuthMode("login");
        return false;
      },
      authMode,
      openAuth: (mode = "login") => setAuthMode(mode),
      closeAuth: () => setAuthMode(null),
    }),
    [me, q, settings, t, setMe, afterAuth, qc, authMode],
  );

  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionCtx);
  if (!ctx) throw new Error("useSession fuera de SessionProvider");
  return ctx;
}

/** Atajo para traducir: const t = useT(); t("nav.home") */
export function useT() {
  return useSession().t;
}
