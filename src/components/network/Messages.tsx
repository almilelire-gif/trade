"use client";
// Mensajes directos: lista de conversaciones (búsqueda, último mensaje, no leídos)
// y ventana de chat con tarjetas compartidas (noticia, operación, gráfico, activo).
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, LineChart, MessagesSquare, PenSquare, Search, Send } from "lucide-react";
import type { ConversationView, MessageView, ShareAttachment } from "@/lib/social";
import { MESSAGE_MAX } from "@/lib/social";
import { ASSETS } from "@/lib/assets";
import { useConversation, useConversations, useUserSearch, type ConversationData } from "@/hooks/network";
import { useMarket } from "@/hooks/queries";
import { api, useSession } from "@/components/providers/Session";
import { useToast } from "@/components/providers/Toaster";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { LOCALE } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ColumnHeader, FeedColumns } from "@/components/layout/Columns";
import { ChartCard, NewsCard, PostEmbed, TickerCard, TradeCard, UserBadges } from "./Cards";
import { Popover } from "./PostCard";
import { RichText } from "./RichText";

function preview(m: MessageView | null, mine: boolean, t: ReturnType<typeof useSession>["t"]) {
  if (!m) return "";
  const card = m.attachment ? (m.attachment.kind === "news" ? `📰 ${m.attachment.title}` : m.attachment.kind === "post" ? `↪ ${t("dm.sharedPost")}` : m.attachment.kind === "trade" ? `📈 ${t("composer.attachTrade")}` : `$${m.attachment.symbol}`) : "";
  return `${mine ? t("dm.you") : ""}${m.body || card}`;
}

function ConversationList({ list, active, onOpen }: { list: ConversationView[]; active: string | null; onOpen(id: string): void }) {
  const { me, t } = useSession();
  const { toast } = useToast();
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase().replace(/^@/, "");
  const search = useUserSearch(term, term.length > 0);
  const filtered = list.filter((c) => !term || c.other.username.includes(term) || c.other.displayName.toLowerCase().includes(term));
  const people = (search.data ?? []).filter((u) => u.username !== me?.username && !filtered.some((c) => c.other.username === u.username));
  const inputRef = useRef<HTMLInputElement>(null);

  const start = async (username: string) => {
    try {
      const { id } = await api<{ id: string }>("/api/messages", { body: { to: username } });
      setQ("");
      onOpen(id);
    } catch (err) {
      toast({ tone: "error", title: t.err(err) });
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between px-4">
        <h1 className="text-[19px] font-bold text-strong">{t("dm.title")}</h1>
        <button className="btn btn-ghost h-9 w-9 px-0" title={t("dm.new")} aria-label={t("dm.new")} onClick={() => inputRef.current?.focus()}>
          <PenSquare className="h-4 w-4" />
        </button>
      </div>
      <div className="px-3 pb-2">
        <div className="flex items-center gap-2 rounded-full border border-line-strong bg-canvas px-4">
          <Search className="h-4 w-4 text-dim" />
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("dm.searchUsers")} className="h-9 flex-1 bg-transparent text-sm outline-none placeholder:text-dim" />
        </div>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto pb-2">
        {filtered.map((c) => {
          const mine = c.lastMessage?.sender === me?.username;
          return (
            <li key={c.id}>
              <button onClick={() => onOpen(c.id)} className={cn("flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-hover", active === c.id && "bg-hover")}>
                <Avatar name={c.other.username} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className={cn("truncate text-sm", c.unread ? "font-semibold text-strong" : "font-medium text-fg")}>{c.other.displayName}</span>
                    <UserBadges user={c.other} />
                    <span className="ml-auto shrink-0 text-[11px] text-dim">{c.lastMessage && <TimeAgo iso={c.lastMessage.createdAt} />}</span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-2">
                    <span className={cn("truncate text-[13px]", c.unread ? "text-fg" : "text-dim")}>{preview(c.lastMessage, mine, t)}</span>
                    {c.unread > 0 && (
                      <span className="num ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-semibold text-white" aria-label={t("dm.unread", { n: c.unread })}>
                        {c.unread}
                      </span>
                    )}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        {term && people.length > 0 && (
          <>
            <li className="px-4 pb-1 pt-3 text-xs font-medium text-dim">{t("dm.people")}</li>
            {people.map((u) => (
              <li key={u.username}>
                <button onClick={() => void start(u.username)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-hover">
                  <Avatar name={u.username} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-strong">
                      <span className="truncate">{u.displayName}</span> <UserBadges user={u} />
                    </span>
                    <span className="block text-xs text-dim">@{u.username}</span>
                  </span>
                </button>
              </li>
            ))}
          </>
        )}
        {!filtered.length && !people.length && (
          <li className="px-4 py-8 text-center text-sm text-dim">
            <p className="font-medium text-muted">{t("dm.empty")}</p>
            <p className="mt-1">{t("dm.emptyBody")}</p>
          </li>
        )}
      </ul>
    </div>
  );
}

function Attachment({ a, data }: { a: ShareAttachment; data: ConversationData }) {
  const { map } = useMarket();
  if (a.kind === "news") return <NewsCard news={a} quotes={map} />;
  if (a.kind === "chart") return <ChartCard chart={a} quotes={map} />;
  if (a.kind === "ticker") return <TickerCard symbol={a.symbol} quotes={map} />;
  if (a.kind === "trade") return <TradeCard trade={data.trades[a.tradeId]} quotes={map} />;
  return <PostEmbed post={data.posts[a.postId]} quotes={map} />;
}

function TickerPicker({ onPick }: { onPick(symbol: string): void }) {
  const { t } = useSession();
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase().replace("$", "");
    return ASSETS.filter((a) => !s || a.symbol.toLowerCase().includes(s) || a.name.toLowerCase().includes(s)).slice(0, 30);
  }, [q]);
  return (
    <Popover
      trigger={(toggle) => (
        <button onClick={toggle} className="btn btn-ghost h-10 w-10 shrink-0 px-0" title={t("dm.attachTicker")} aria-label={t("dm.attachTicker")}>
          <LineChart className="h-[18px] w-[18px]" />
        </button>
      )}
    >
      {(close) => (
        <div className="w-64">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("composer.pickChart")} className="mx-2 mb-1 h-9 w-[calc(100%-16px)] rounded border border-line bg-canvas px-2 text-sm outline-none" />
          <ul className="max-h-60 overflow-y-auto">
            {list.map((a) => (
              <li key={a.symbol}>
                <button
                  onClick={() => {
                    close();
                    onPick(a.symbol);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-hover"
                >
                  <AssetLogo symbol={a.symbol} size={20} />
                  <span className="min-w-0 flex-1 truncate">{a.name}</span>
                  <span className="num text-xs text-dim">{a.symbol}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Popover>
  );
}

function ChatWindow({ id, onBack }: { id: string; onBack(): void }) {
  const { me, t } = useSession();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data, isLoading, isError } = useConversation(id);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const count = data?.messages.length ?? 0;

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [count, id]);

  const send = async (attachment: ShareAttachment | null = null) => {
    const body = text.trim();
    if ((!body && !attachment) || sending) return;
    setSending(true);
    try {
      const { message } = await api<{ message: MessageView }>(`/api/messages/${id}`, { body: { body: attachment ? "" : body, attachment } });
      if (!attachment) setText("");
      qc.setQueryData<ConversationData>(["dm", "conv", id], (old) => (old ? { ...old, messages: [...old.messages, message] } : old));
      void qc.invalidateQueries({ queryKey: ["dm"] });
    } catch (err) {
      toast({ tone: "error", title: t.err(err) });
    } finally {
      setSending(false);
    }
  };

  if (isLoading) return <SkeletonRows rows={6} className="p-5" />;
  if (isError || !data) return <EmptyState icon={MessagesSquare} title={t("err.generic")} />;
  const other = data.conversation.other;

  // Separadores por día.
  let lastDay = "";
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-3">
        <button onClick={onBack} className="btn btn-ghost h-9 w-9 px-0 md:hidden" aria-label={t("common.back")}>
          <ArrowLeft className="h-4 w-4" />
        </button>
        <Link href={`/trader/${other.username}`} className="flex min-w-0 items-center gap-3 hover:opacity-90">
          <Avatar name={other.username} size={36} />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-strong">
              <span className="truncate">{other.displayName}</span> <UserBadges user={other} />
            </span>
            <span className="block text-xs text-dim">@{other.username}</span>
          </span>
        </Link>
      </header>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {data.messages.map((m) => {
          const mine = m.sender === me?.username;
          const day = new Date(m.createdAt).toLocaleDateString(LOCALE[t.lang], { weekday: "long", day: "numeric", month: "long" });
          const sep = day !== lastDay;
          lastDay = day;
          return (
            <div key={m.id}>
              {sep && <p className="py-2 text-center text-[11px] text-dim first-letter:uppercase">{day}</p>}
              <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <div className={cn("max-w-[85%] space-y-1.5 sm:max-w-[70%]", mine && "items-end")}>
                  {m.body && (
                    <p className={cn("whitespace-pre-line break-words rounded-2xl px-3.5 py-2 text-[15px] leading-relaxed", mine ? "rounded-br-md bg-brand text-white [&_a]:text-white [&_a]:underline [&_button]:text-white [&_button]:underline" : "rounded-bl-md bg-elevated text-fg")}>
                      <RichText text={m.body} />
                    </p>
                  )}
                  {m.attachment && (
                    <div className="w-[320px] max-w-full">
                      <Attachment a={m.attachment} data={data} />
                    </div>
                  )}
                  <p className={cn("px-1 text-[10px] text-dim", mine && "text-right")}>{new Date(m.createdAt).toLocaleTimeString(LOCALE[t.lang], { hour: "2-digit", minute: "2-digit" })}</p>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      <div className="flex shrink-0 items-center gap-1.5 border-t border-line p-3">
        <TickerPicker onPick={(symbol) => void send({ kind: "ticker", symbol })} />
        <input
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MESSAGE_MAX))}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && void send()}
          placeholder={t("dm.placeholder")}
          className="input h-10 flex-1"
          aria-label={t("dm.placeholder")}
        />
        <button onClick={() => void send()} disabled={!text.trim() || sending} className="btn btn-primary h-10 w-10 shrink-0 px-0" aria-label={t("common.send")}>
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function MessagesView() {
  const { me, ready, t, openAuth, demo } = useSession();
  const router = useRouter();
  const sp = useSearchParams();
  const active = sp.get("c");
  const convs = useConversations();
  const open = (id: string | null) => router.replace(id ? `/messages?c=${id}` : "/messages", { scroll: false });

  if (!ready)
    return (
      <FeedColumns>
        <SkeletonRows rows={6} className="p-5" />
      </FeedColumns>
    );
  if (!me)
    return (
      <FeedColumns>
        <ColumnHeader title={t("dm.title")} />
        <EmptyState icon={MessagesSquare} title={t("dm.title")} body={t("dm.loginBody")}>
          <div className="mt-2 flex gap-2">
            <button className="btn btn-primary rounded-full px-5" onClick={() => openAuth("login")}>
              {t("nav.login")}
            </button>
            <button className="btn rounded-full px-5" onClick={() => void demo().catch(() => undefined)}>
              {t("auth.demo")}
            </button>
          </div>
        </EmptyState>
      </FeedColumns>
    );

  return (
    <div className="app-viewport mx-auto grid min-h-[420px] max-w-[1080px] grid-cols-1 overflow-hidden border-line md:grid-cols-[360px_minmax(0,1fr)] sm:border-x">
      <div className={cn("min-h-0 border-line md:border-r", active && "hidden md:block")}>
        {convs.isLoading ? <SkeletonRows rows={6} className="p-4" /> : <ConversationList list={convs.data?.conversations ?? []} active={active} onOpen={open} />}
      </div>
      <div className={cn("min-h-0", !active && "hidden md:block")}>
        {active ? (
          <ChatWindow key={active} id={active} onBack={() => open(null)} />
        ) : (
          <div className="flex h-full items-center justify-center">
            <EmptyState icon={MessagesSquare} title={t("dm.select")} body={t("dm.selectBody")} />
          </div>
        )}
      </div>
    </div>
  );
}
