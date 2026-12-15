"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import type { Comment } from "@/lib/types";
import { postJSON } from "@/hooks/queries";
import { useUser } from "@/components/providers/UserState";
import { useSession } from "@/components/providers/Session";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { Skeleton } from "@/components/ui/Skeleton";

export function CommentsThread({ tradeId }: { tradeId: string }) {
  const { handle } = useUser();
  const { requireAuth } = useSession();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ["comments", tradeId],
    queryFn: async () => ((await (await fetch(`/api/trades/${tradeId}/comments`)).json()) as { comments: Comment[] }).comments,
  });
  const send = async () => {
    if (!text.trim()) return;
    if (!requireAuth()) return;
    setBusy(true);
    try {
      await postJSON(`/api/trades/${tradeId}/comments`, { body: text });
      setText("");
      await qc.invalidateQueries({ queryKey: ["comments", tradeId] });
      await qc.invalidateQueries({ queryKey: ["trader"] });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-2 rounded-md border border-line bg-canvas p-3">
      {isLoading ? (
        <Skeleton className="h-8 w-full" />
      ) : data?.length ? (
        data.map((c) => (
          <div key={c.id} className="text-xs">
            <Link href={`/trader/${c.username}`} className="font-medium text-fg hover:underline">
              @{c.username}
            </Link>{" "}
            <TimeAgo iso={c.createdAt} className="text-[10px] text-dim" />
            <p className="mt-0.5 text-muted">{c.body}</p>
          </div>
        ))
      ) : (
        <p className="text-xs text-dim">Sin comentarios todavía. Abre el debate.</p>
      )}
      <div className="flex gap-2 pt-1">
        <input value={text} onChange={(e) => setText(e.target.value.slice(0, 500))} onKeyDown={(e) => e.key === "Enter" && send()} placeholder={`Comentar como @${handle}…`} className="input h-9 text-sm" />
        <button onClick={send} disabled={busy || !text.trim()} className="btn h-8 px-2" aria-label="Enviar comentario">
          <Send className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
