"use client";
// Acceso: iniciar sesión, crear cuenta (con idioma) o entrar en modo demo.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { LANGS, type Lang } from "@/lib/social";
import { useSession, type AuthMode } from "@/components/providers/Session";
import { useToast } from "@/components/providers/Toaster";
import { Modal } from "@/components/ui/Modal";
import { BrandMark } from "@/components/ui/BrandLogo";
import { cn } from "@/lib/utils";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-dim">{hint}</span>}
    </label>
  );
}

export function AuthForm({ initialMode = "login", onDone }: { initialMode?: AuthMode; onDone?(): void }) {
  const { t, login, signup, demo, settings, updateSettings, storage } = useSession();
  const { toast } = useToast();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [f, setF] = useState({ login: "", password: "", username: "", displayName: "", email: "" });
  const [lang, setLang] = useState<Lang>(settings.lang);
  useEffect(() => setMode(initialMode), [initialMode]);
  useEffect(() => setLang(settings.lang), [settings.lang]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: k === "username" ? e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") : e.target.value }));

  const run = async (fn: () => Promise<{ displayName: string }>) => {
    setBusy(true);
    setErr(null);
    try {
      const me = await fn();
      toast({ tone: "success", title: t("auth.welcome", { name: me.displayName }) });
      onDone?.();
    } catch (e) {
      setErr(t.err(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "login") void run(() => login(f.login, f.password));
    else void run(() => signup({ username: f.username, displayName: f.displayName || f.username, email: f.email || undefined, password: f.password, lang }));
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-md bg-[#08090B]">
          <BrandMark size={22} className="text-[#D3D6DB]" />
        </span>
        <div>
          <p className="text-lg font-semibold text-strong">{mode === "login" ? t("auth.loginTitle") : t("auth.signupTitle")}</p>
          <p className="text-[13px] text-dim">{mode === "login" ? t("auth.loginSubtitle") : t("auth.signupSubtitle")}</p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-3.5">
        {mode === "login" ? (
          <Field label={t("auth.login")}>
            <input autoFocus autoComplete="username" value={f.login} onChange={set("login")} className="input" required />
          </Field>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Field label={t("auth.username")} hint={t("auth.usernameHint")}>
                <span className="relative block">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-dim">@</span>
                  <input autoFocus autoComplete="username" value={f.username} onChange={set("username")} maxLength={20} minLength={3} className="input num pl-7" required />
                </span>
              </Field>
              <Field label={t("auth.displayName")}>
                <input autoComplete="name" value={f.displayName} onChange={set("displayName")} maxLength={40} className="input" />
              </Field>
            </div>
            <Field label={t("auth.email")}>
              <input type="email" autoComplete="email" value={f.email} onChange={set("email")} className="input" />
            </Field>
          </>
        )}
        <Field label={t("auth.password")} hint={mode === "signup" ? t("auth.passwordHint") : undefined}>
          <input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={f.password} onChange={set("password")} minLength={mode === "signup" ? 8 : 1} className="input" required />
        </Field>
        {mode === "signup" && (
          <Field label={t("auth.language")}>
            <div className="flex gap-2">
              {LANGS.map((l) => (
                <button
                  type="button"
                  key={l.id}
                  onClick={() => {
                    setLang(l.id);
                    void updateSettings({ lang: l.id });
                  }}
                  className={cn("chip h-9 flex-1 justify-center", lang === l.id && "chip-active")}
                  aria-pressed={lang === l.id}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </Field>
        )}
        {err && (
          <p role="alert" className="rounded-md border border-bear/30 bg-bear/10 px-3 py-2 text-sm text-bear">
            {err}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn btn-primary h-10 w-full">
          {mode === "login" ? t("auth.submitLogin") : t("auth.submitSignup")}
        </button>
      </form>

      <div className="flex items-center gap-3 text-xs text-dim">
        <span className="h-px flex-1 bg-line" /> {t("auth.or")} <span className="h-px flex-1 bg-line" />
      </div>
      <div>
        <button disabled={busy} onClick={() => void run(demo)} className="btn h-10 w-full">
          <Sparkles className="h-4 w-4" /> {t("auth.demo")}
        </button>
        <p className="mt-1.5 text-center text-[11px] text-dim">{t("auth.demoHint")}</p>
      </div>

      <p className="text-center text-sm text-muted">
        {mode === "login" ? t("auth.noAccount") : t("auth.haveAccount")}{" "}
        <button className="font-medium text-brand-text hover:underline" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? t("nav.signup") : t("nav.login")}
        </button>
      </p>
      {storage === "memory" && <p className="text-center text-[11px] leading-relaxed text-dim">{t("auth.memoryWarning")}</p>}
    </div>
  );
}

export function AuthModal() {
  const { authMode, closeAuth, t } = useSession();
  return (
    <Modal open={!!authMode} onClose={closeAuth} title={t("auth.required")} className="sm:max-w-md">
      {authMode && (
        <div className="px-5 pb-6">
          <AuthForm initialMode={authMode} onDone={closeAuth} />
        </div>
      )}
    </Modal>
  );
}

/** Página completa de acceso (/login, /signup). Redirige al inicio al entrar. */
export function AuthPage({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const { me, ready } = useSession();
  useEffect(() => {
    if (ready && me) router.replace("/");
  }, [ready, me, router]);
  return (
    <div className="mx-auto max-w-md py-6">
      <div className="panel p-6">
        <AuthForm initialMode={mode} onDone={() => router.replace("/")} />
      </div>
    </div>
  );
}
