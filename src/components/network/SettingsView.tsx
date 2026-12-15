"use client";
// Ajustes: cuenta y perfil, idioma, privacidad, visualización, mercado y feed.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, LogOut } from "lucide-react";
import { LANGS, type Currency, type DmPolicy, type FeedSensitivity, type LiveMode } from "@/lib/social";
import { avatarChoices } from "@/lib/avatars";
import type { TraderStyle } from "@/lib/types";
import { useSession } from "@/components/providers/Session";
import { useUser } from "@/components/providers/UserState";
import { useToast } from "@/components/providers/Toaster";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import { STYLE_KEY } from "./Profile";

function Section({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="panel scroll-mt-24">
      <div className="panel-header">
        <h2 className="panel-title">{title}</h2>
      </div>
      <div className="space-y-5 px-5 pb-5">{children}</div>
    </section>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <p className="text-sm font-medium text-fg">{label}</p>
        {hint && <p className="mt-0.5 text-xs leading-relaxed text-dim">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Choice<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange(v: T): void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup">
      {options.map((o) => (
        <button key={o.value} role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)} className={cn("chip h-8", value === o.value && "chip-active")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange(v: boolean): void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cn("relative h-6 w-11 rounded-full transition-colors", on ? "bg-brand" : "bg-line-strong")}>
      <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform", on ? "translate-x-[22px]" : "translate-x-0.5")} />
    </button>
  );
}

function ProfileForm() {
  const { me, t, updateProfile } = useSession();
  const { toast } = useToast();
  const [displayName, setName] = useState(me?.displayName ?? "");
  const [bio, setBio] = useState(me?.bio ?? "");
  const [style, setStyle] = useState<TraderStyle>(me?.style ?? "SWING");
  const [seed, setSeed] = useState(me?.avatarSeed ?? me?.username ?? "");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!me) return;
    setName(me.displayName);
    setBio(me.bio);
    setStyle(me.style);
    setSeed(me.avatarSeed);
  }, [me]);
  if (!me) return null;
  const dirty = displayName !== me.displayName || bio !== me.bio || style !== me.style || seed !== me.avatarSeed;
  const save = async () => {
    setBusy(true);
    try {
      await updateProfile({ displayName: displayName.trim(), bio, style, avatarSeed: seed });
      toast({ tone: "success", title: t("settings.saved") });
    } catch (err) {
      toast({ tone: "error", title: t.err(err) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div>
        <p className="text-sm font-medium text-fg">{t("settings.avatar")}</p>
        <p className="mt-0.5 text-xs text-dim">{t("settings.avatarHint")}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {avatarChoices(me.username).map((s) => (
            <button key={s} onClick={() => setSeed(s)} className={cn("relative rounded-full p-0.5 transition-colors", seed === s ? "bg-brand" : "hover:bg-line-strong")} aria-pressed={seed === s}>
              <Avatar name={me.username} seed={s} size={48} />
              {seed === s && (
                <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white">
                  <Check className="h-3 w-3" />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">{t("settings.displayName")}</span>
          <input value={displayName} maxLength={40} onChange={(e) => setName(e.target.value)} className="input" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">@</span>
          <input value={me.username} disabled className="input num opacity-60" />
        </label>
      </div>
      <label className="block">
        <span className="mb-1.5 flex justify-between text-xs font-medium text-muted">
          {t("settings.bio")} <span className="num text-dim">{bio.length}/160</span>
        </span>
        <textarea value={bio} maxLength={160} rows={2} onChange={(e) => setBio(e.target.value)} className="input h-auto resize-none py-2.5" />
      </label>
      <Row label={t("settings.style")}>
        <Choice<TraderStyle> value={style} onChange={setStyle} options={(Object.keys(STYLE_KEY) as TraderStyle[]).map((s) => ({ value: s, label: t(STYLE_KEY[s]) }))} />
      </Row>
      <div className="flex justify-end gap-2">
        <Link href={`/trader/${me.username}`} className="btn h-10">
          {t("nav.myProfile")}
        </Link>
        <button onClick={() => void save()} disabled={!dirty || busy || !displayName.trim()} className="btn btn-primary h-10">
          {t("common.save")}
        </button>
      </div>
    </>
  );
}

export function SettingsView() {
  const { me, t, settings, updateSettings, logout, openAuth, storage } = useSession();
  const { sound, setSound } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  const set = async (patch: Parameters<typeof updateSettings>[0]) => {
    try {
      await updateSettings(patch);
      toast({ tone: "success", title: t("settings.saved") });
    } catch (err) {
      toast({ tone: "error", title: t.err(err) });
    }
  };

  return (
    <div className="mx-auto max-w-[820px] space-y-5">
      <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
        <h1 className="text-xl font-semibold text-strong">{t("settings.title")}</h1>
        <p className="text-[13px] text-dim">{t("settings.subtitle")}</p>
      </div>

      <Section title={t("settings.account")} id="account">
        {me ? (
          <>
            {me.isDemo && <p className="rounded-md border border-warn/30 bg-warn/10 px-3 py-2 text-sm text-warn">{t("settings.demoAccount")}</p>}
            <ProfileForm />
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <p className="min-w-0 flex-1 text-sm text-muted">{t("settings.anonymous")}</p>
            <button className="btn btn-primary h-9" onClick={() => openAuth("signup")}>
              {t("nav.signup")}
            </button>
            <button className="btn h-9" onClick={() => openAuth("login")}>
              {t("nav.login")}
            </button>
          </div>
        )}
      </Section>

      <Section title={t("settings.language")} id="language">
        <Row label={t("settings.language")} hint={t("settings.languageHint")}>
          <Choice value={settings.lang} onChange={(lang) => void set({ lang })} options={LANGS.map((l) => ({ value: l.id, label: l.label }))} />
        </Row>
      </Section>

      <Section title={t("settings.market")} id="market">
        <Row label={t("settings.currency")} hint={t("settings.currencyHint")}>
          <Choice<Currency>
            value={settings.currency}
            onChange={(currency) => void set({ currency })}
            options={[
              { value: "USD", label: "$ USD" },
              { value: "EUR", label: "€ EUR" },
            ]}
          />
        </Row>
        <Row label={t("settings.sensitivity")}>
          <Choice<FeedSensitivity>
            value={settings.feedSensitivity}
            onChange={(feedSensitivity) => void set({ feedSensitivity })}
            options={[
              { value: "all", label: t("settings.sensAll") },
              { value: "medium", label: t("settings.sensMedium") },
              { value: "high", label: t("settings.sensHigh") },
            ]}
          />
        </Row>
        <Row label={t("settings.live")}>
          <Choice<LiveMode>
            value={settings.liveMode}
            onChange={(liveMode) => void set({ liveMode })}
            options={[
              { value: "realtime", label: t("settings.liveRealtime") },
              { value: "normal", label: t("settings.liveNormal") },
              { value: "manual", label: t("settings.liveManual") },
            ]}
          />
        </Row>
        <Row label={t("settings.alerts")}>
          <Toggle on={settings.newsAlerts} onChange={(newsAlerts) => void set({ newsAlerts })} label={t("settings.alerts")} />
        </Row>
        <Row label={t("settings.sound")}>
          <Toggle on={sound} onChange={setSound} label={t("settings.sound")} />
        </Row>
      </Section>

      <Section title={t("settings.privacy")} id="privacy">
        <Row label={t("settings.dmPolicy")}>
          <Choice<DmPolicy>
            value={settings.dmPolicy}
            onChange={(dmPolicy) => void set({ dmPolicy })}
            options={[
              { value: "everyone", label: t("settings.dmEveryone") },
              { value: "following", label: t("settings.dmFollowing") },
            ]}
          />
        </Row>
      </Section>

      <Section title={t("settings.display")} id="display">
        <Row label={t("settings.compact")}>
          <Toggle on={settings.compact} onChange={(compact) => void set({ compact })} label={t("settings.compact")} />
        </Row>
      </Section>

      {me && (
        <Section title={t("settings.session")} id="session">
          <Row label={t("settings.signedInAs", { user: me.username })} hint={storage === "memory" ? t("auth.memoryWarning") : undefined}>
            <button
              className="btn h-9"
              onClick={async () => {
                await logout();
                toast({ tone: "info", title: t("auth.loggedOut") });
                router.push("/");
              }}
            >
              <LogOut className="h-4 w-4" /> {t("nav.logout")}
            </button>
          </Row>
        </Section>
      )}
    </div>
  );
}
