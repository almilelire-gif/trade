"use client";
// Editor de publicaciones: texto con $TICKER + tarjeta adjunta (noticia, gráfico u
// operación) o cita de otra publicación. Se usa en el feed y en un modal global.
import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BarChart3, LineChart, Newspaper, Search, X } from "lucide-react";
import type { Attachment, PostView } from "@/lib/social";
import { POST_MAX } from "@/lib/social";
import { ASSETS } from "@/lib/assets";
import { useFeed, useMarket } from "@/hooks/queries";
import { api, useSession } from "@/components/providers/Session";
import { useUI } from "@/components/providers/UIState";
import { useToast } from "@/components/providers/Toaster";
import { Avatar } from "@/components/ui/Avatar";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { Modal } from "@/components/ui/Modal";
import { Segmented } from "@/components/ui/Segmented";
import { SourceIcon, sourceName } from "@/components/ui/SourceIcon";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { cn } from "@/lib/utils";
import { ChartCard, NewsCard, PostEmbed } from "./Cards";

type Picker = "news" | "chart" | null;

function NewsPicker({ onPick }: { onPick(a: Attachment): void }) {
  const { t } = useSession();
  const { data } = useFeed();
  const [q, setQ] = useState("");
  const items = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (data?.items ?? [])
      .filter((i) => i.sourceType !== "community")
      .filter((i) => !s || i.title.toLowerCase().includes(s) || i.tickers.some((x) => x.toLowerCase() === s.replace("$", "")))
      .slice(0, 30);
  }, [data, q]);
  return (
    <div className="rounded-md border border-line bg-canvas">
      <div className="flex items-center gap-2 border-b border-line px-3">
        <Search className="h-4 w-4 text-dim" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("composer.searchNews")} className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-dim" />
      </div>
      <ul className="max-h-64 overflow-y-auto py-1">
        {items.map((n) => (
          <li key={n.id}>
            <button
              className="flex w-full items-start gap-2.5 px-3 py-2 text-left hover:bg-hover"
              onClick={() =>
                onPick({
                  kind: "news",
                  id: n.id,
                  title: n.title,
                  source: n.source,
                  url: n.url,
                  publishedAt: n.publishedAt,
                  tickers: n.tickers.slice(0, 4),
                  sentiment: n.sentiment,
                  impact: n.impact,
                  demo: n.quality === "demo" || undefined,
                })
              }
            >
              <SourceIcon item={n} size={18} className="mt-0.5" />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm text-fg">{n.title}</span>
                <span className="text-xs text-dim">
                  {sourceName(n)} · <TimeAgo iso={n.publishedAt} />
                </span>
              </span>
            </button>
          </li>
        ))}
        {!items.length && <li className="px-3 py-4 text-sm text-dim">—</li>}
      </ul>
    </div>
  );
}

function ChartPicker({ onPick }: { onPick(a: Attachment): void }) {
  const { t } = useSession();
  const { map } = useMarket();
  const [q, setQ] = useState("");
  const [range, setRange] = useState<"24h" | "1m">("24h");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase().replace("$", "");
    return ASSETS.filter((a) => !s || a.symbol.toLowerCase().includes(s) || a.name.toLowerCase().includes(s)).slice(0, 40);
  }, [q]);
  return (
    <div className="rounded-md border border-line bg-canvas">
      <div className="flex items-center gap-2 border-b border-line px-3">
        <Search className="h-4 w-4 text-dim" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("composer.pickChart")} className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-dim" />
        <Segmented
          size="xs"
          value={range}
          onChange={setRange}
          options={[
            { value: "24h", label: t("composer.range24h") },
            { value: "1m", label: t("composer.range1m") },
          ]}
        />
      </div>
      <ul className="grid max-h-64 grid-cols-1 overflow-y-auto py-1 sm:grid-cols-2">
        {list.map((a) => {
          const quote = map[a.symbol];
          return (
            <li key={a.symbol}>
              <button
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-hover"
                onClick={() => onPick({ kind: "chart", symbol: a.symbol, price: quote?.price ?? 0, change1d: quote?.change1d ?? 0, range })}
              >
                <AssetLogo symbol={a.symbol} size={22} />
                <span className="min-w-0 flex-1 truncate text-sm text-fg">{a.name}</span>
                <span className="num text-xs text-dim">{a.symbol}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Composer({ preset, onDone, autoFocus = false, className }: { preset?: { text?: string; attachment?: Attachment; quote?: PostView }; onDone?(): void; autoFocus?: boolean; className?: string }) {
  const { me, t, openAuth, demo } = useSession();
  const { openNewTrade } = useUI();
  const { toast } = useToast();
  const { map } = useMarket();
  const qc = useQueryClient();
  const [text, setText] = useState(preset?.text ?? "");
  const [attachment, setAttachment] = useState<Attachment | null>(preset?.attachment ?? null);
  const [picker, setPicker] = useState<Picker>(null);
  const [busy, setBusy] = useState(false);
  const quote = preset?.quote;

  useEffect(() => {
    setText(preset?.text ?? "");
    setAttachment(preset?.attachment ?? null);
  }, [preset]);

  if (!me)
    return (
      <div className={cn("px-4 py-5", className)}>
        <p className="text-[17px] font-bold text-strong">{t("nav.joinTitle")}</p>
        <p className="mt-1 text-sm text-muted">{t("nav.joinBody")}</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button className="btn btn-primary h-10 rounded-full px-5 font-semibold" onClick={() => openAuth("signup")}>
            {t("nav.signup")}
          </button>
          <button className="btn h-10 rounded-full px-5 font-semibold" onClick={() => void demo().catch(() => undefined)}>
            {t("auth.demo")}
          </button>
        </div>
      </div>
    );

  const canPost = (text.trim().length > 0 || (!!attachment && !quote)) && text.length <= POST_MAX && !busy;
  const submit = async () => {
    if (!canPost) return;
    setBusy(true);
    try {
      await api("/api/posts", { body: { body: text.trim(), attachment, repostOfId: quote?.id } });
      setText("");
      setAttachment(null);
      setPicker(null);
      toast({ tone: "success", title: t("composer.posted") });
      await qc.invalidateQueries({ queryKey: ["posts"] });
      onDone?.();
    } catch (err) {
      toast({ tone: "error", title: t.err(err) });
    } finally {
      setBusy(false);
    }
  };

  const left = POST_MAX - text.length;
  return (
    <div className={cn("flex gap-3 px-4 py-4", className)}>
      <Avatar name={me.username} size={40} className="hidden sm:inline-block" />
      <div className="min-w-0 flex-1 space-y-3">
        <textarea
          autoFocus={autoFocus}
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, POST_MAX + 50))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void submit();
          }}
          rows={quote || attachment ? 2 : 3}
          placeholder={quote ? t("composer.quotePlaceholder") : t("composer.placeholder")}
          title={t("composer.hint")}
          className="block w-full resize-none bg-transparent text-[16px] leading-relaxed text-strong outline-none placeholder:text-dim"
        />
        {attachment && (
          <div className="relative">
            <button onClick={() => setAttachment(null)} className="absolute -right-2 -top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-line-strong bg-elevated text-muted hover:text-strong" aria-label={t("composer.remove")} title={t("composer.remove")}>
              <X className="h-3.5 w-3.5" />
            </button>
            {attachment.kind === "news" ? <NewsCard news={attachment} quotes={map} /> : attachment.kind === "chart" ? <ChartCard chart={attachment} quotes={map} /> : null}
          </div>
        )}
        {quote && <PostEmbed post={quote} quotes={map} />}
        {picker === "news" && (
          <NewsPicker
            onPick={(a) => {
              setAttachment(a);
              setPicker(null);
            }}
          />
        )}
        {picker === "chart" && (
          <ChartPicker
            onPick={(a) => {
              setAttachment(a);
              setPicker(null);
            }}
          />
        )}
        <div className="flex flex-wrap items-center gap-1 border-t border-line-soft pt-3">
          {!quote && (
            <>
              <button title={t("composer.attachNews")} className={cn("chip rounded-full px-2.5", picker === "news" && "chip-active")} onClick={() => setPicker((p) => (p === "news" ? null : "news"))}>
                <Newspaper className="h-[18px] w-[18px] text-brand-text" /> <span className="hidden sm:inline">{t("composer.attachNews")}</span>
              </button>
              <button title={t("composer.attachChart")} className={cn("chip rounded-full px-2.5", picker === "chart" && "chip-active")} onClick={() => setPicker((p) => (p === "chart" ? null : "chart"))}>
                <LineChart className="h-[18px] w-[18px] text-brand-text" /> <span className="hidden sm:inline">{t("composer.attachChart")}</span>
              </button>
              <button
                title={t("composer.attachTrade")}
                className="chip rounded-full px-2.5"
                onClick={() => {
                  onDone?.();
                  openNewTrade();
                }}
              >
                <BarChart3 className="h-[18px] w-[18px] text-brand-text" /> <span className="hidden sm:inline">{t("composer.attachTrade")}</span>
              </button>
            </>
          )}
          <span className={cn("num ml-auto text-xs", left < 0 ? "text-bear" : left < 40 ? "text-warn" : "text-dim")}>{left}</span>
          <button onClick={submit} disabled={!canPost} className="btn btn-primary ml-2 h-9 rounded-full px-5 font-semibold">
            {t("composer.publish")}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Modal global para publicar (desde noticias, gráficos, citas…). */
export function ComposerModal() {
  const { composer, closeComposer } = useUI();
  const { t } = useSession();
  return (
    <Modal open={!!composer} onClose={closeComposer} title={composer?.quote ? t("composer.quoteTitle") : t("composer.title")} className="sm:max-w-xl">
      {composer && <Composer preset={composer} onDone={closeComposer} autoFocus className="px-5 pb-5 pt-0" />}
    </Modal>
  );
}
