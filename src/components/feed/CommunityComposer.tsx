"use client";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { useUser } from "@/components/providers/UserState";
import { useToast } from "@/components/providers/Toaster";
import { postJSON } from "@/hooks/queries";
import { Avatar } from "@/components/ui/Avatar";

export function CommunityComposer() {
  const { handle } = useUser();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const { toast } = useToast();

  const submit = async () => {
    if (text.trim().length < 3) return;
    setBusy(true);
    try {
      await postJSON("/api/feed", { username: handle, text });
      setText("");
      await qc.invalidateQueries({ queryKey: ["feed"] });
      toast({ tone: "success", title: "Publicado en el Radar", body: "Tu mensaje ya es visible para la comunidad." });
    } catch (e) {
      toast({ tone: "error", title: "No se pudo publicar", body: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel p-3">
      <div className="flex gap-3">
        <Avatar name={handle || "?"} color="#3B82F6" size={32} />
        <div className="min-w-0 flex-1">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 280))}
            onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === "Enter" && submit()}
            rows={2}
            placeholder="Comparte un dato rápido con la comunidad… usa $TICKER para etiquetar"
            className="input h-auto resize-none py-2"
            aria-label="Mensaje para la comunidad"
          />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[11px] text-dim">
              como <span className="text-muted">@{handle}</span> · <span className="num">{text.length}/280</span>
            </span>
            <button onClick={submit} disabled={busy || text.trim().length < 3} className="btn btn-primary h-7">
              <Send className="h-3.5 w-3.5" /> Publicar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
