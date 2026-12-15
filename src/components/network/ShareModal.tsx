"use client";
// Compartir por mensaje directo una noticia, operación, activo o publicación.
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Search } from "lucide-react";
import type { PublicUser } from "@/lib/social";
import { useConversations, useUserSearch } from "@/hooks/network";
import { useMarket } from "@/hooks/queries";
import { api, useSession } from "@/components/providers/Session";
import { useUI } from "@/components/providers/UIState";
import { useToast } from "@/components/providers/Toaster";
import { Avatar } from "@/components/ui/Avatar";
import { Modal } from "@/components/ui/Modal";
import { ChartCard, NewsCard, TickerCard, UserBadges } from "./Cards";

export function ShareModal() {
  const { share, closeShare } = useUI();
  const { me, t } = useSession();
  const { toast } = useToast();
  const { map } = useMarket();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const convs = useConversations();
  const search = useUserSearch(q.trim(), !!share && q.trim().length > 0);

  const people = useMemo<PublicUser[]>(() => {
    if (q.trim()) return (search.data ?? []).filter((u) => u.username !== me?.username);
    return (convs.data?.conversations ?? []).map((c) => c.other);
  }, [q, search.data, convs.data, me]);

  if (!share || !me) return null;

  const send = async (u: PublicUser) => {
    setBusy(u.username);
    try {
      const { id } = await api<{ id: string }>("/api/messages", { body: { to: u.username } });
      await api(`/api/messages/${id}`, { body: { body: note.trim(), attachment: share } });
      toast({ tone: "success", title: t("dm.sent", { user: u.username }) });
      void qc.invalidateQueries({ queryKey: ["dm"] });
      setNote("");
      setQ("");
      closeShare();
    } catch (err) {
      toast({ tone: "error", title: t.err(err) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal open onClose={closeShare} title={t("dm.shareTitle")}>
      <div className="space-y-4 px-5 pb-5">
        {share.kind === "news" && <NewsCard news={share} quotes={map} />}
        {share.kind === "chart" && <ChartCard chart={share} quotes={map} />}
        {share.kind === "ticker" && <TickerCard symbol={share.symbol} quotes={map} />}
        <input value={note} onChange={(e) => setNote(e.target.value.slice(0, 1000))} placeholder={t("dm.shareNote")} className="input" />
        <div className="flex items-center gap-2 rounded-md border border-line-strong bg-canvas px-3">
          <Search className="h-4 w-4 text-dim" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("dm.searchUsers")} className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-dim" />
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-dim">{q.trim() ? t("dm.people") : t("dm.recent")}</p>
          <ul className="max-h-72 overflow-y-auto">
            {people.map((u) => (
              <li key={u.username}>
                <button disabled={!!busy} onClick={() => void send(u)} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-hover disabled:opacity-60">
                  <Avatar name={u.username} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-strong">
                      <span className="truncate">{u.displayName}</span> <UserBadges user={u} />
                    </span>
                    <span className="text-xs text-dim">@{u.username}</span>
                  </span>
                  <span className="btn h-8 px-3 text-xs">{busy === u.username ? "…" : t("common.send")}</span>
                </button>
              </li>
            ))}
            {!people.length && <li className="px-2 py-3 text-sm text-dim">{t("dm.emptyBody")}</li>}
          </ul>
        </div>
      </div>
    </Modal>
  );
}
