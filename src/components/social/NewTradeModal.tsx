"use client";
// Publicar operación (paper trading verificado): el precio de entrada lo fija el servidor.
import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { useUI } from "@/components/providers/UIState";
import { useUser } from "@/components/providers/UserState";
import { useSession } from "@/components/providers/Session";
import { useToast } from "@/components/providers/Toaster";
import { postJSON, useMarket } from "@/hooks/queries";
import { ASSETS } from "@/lib/assets";
import type { TradeHorizon, TradePost, TradeSide } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";
import { Segmented } from "@/components/ui/Segmented";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { QUALITY_HUMAN } from "@/lib/humanize";
import { FlashPrice, Change } from "@/components/ui/Price";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { cn } from "@/lib/utils";

export function NewTradeModal() {
  const { newTrade, closeNewTrade } = useUI();
  const { openPaper } = useUser();
  const { me, requireAuth, t } = useSession();
  const handle = me?.username ?? "";
  const { map } = useMarket();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [symbol, setSymbol] = useState("NVDA");
  const [side, setSide] = useState<TradeSide>("BUY");
  const [alloc, setAlloc] = useState(5);
  const [horizon, setHorizon] = useState<TradeHorizon>("SWING");
  const [thesis, setThesis] = useState("");
  const [mirror, setMirror] = useState(true);
  const [busy, setBusy] = useState(false);

  // Publicar exige sesión: si no la hay se abre el acceso y se cierra este diálogo.
  useEffect(() => {
    if (newTrade && !requireAuth()) closeNewTrade();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newTrade]);

  useEffect(() => {
    if (newTrade) {
      if (newTrade.symbol) setSymbol(newTrade.symbol);
      if (newTrade.side) setSide(newTrade.side);
      setThesis("");
    }
  }, [newTrade]);

  const q = map[symbol];
  const options = useMemo(() => ASSETS.map((a) => a.symbol), []);

  const submit = async () => {
    setBusy(true);
    try {
      const { trade } = await postJSON<{ trade: TradePost }>("/api/trades", { symbol, side, allocationPct: alloc, thesis, horizon });
      if (mirror) openPaper({ symbol, side, entryPrice: trade.entryPrice, notional: Math.round(alloc * 100), copiedFrom: handle });
      await Promise.all(["trades", "leaderboard", "trader", "asset", "posts", "profile"].map((k) => qc.invalidateQueries({ queryKey: [k] })));
      toast({ tone: "success", title: `Trade publicado: ${side === "BUY" ? "compra" : "venta"} de ${symbol}`, body: `Precio de entrada verificado: ${trade.entryPrice.toFixed(2)}.` });
      closeNewTrade();
    } catch (e) {
      toast({ tone: "error", title: t.err(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={!!newTrade} onClose={closeNewTrade} title="Publicar un trade">
      <div className="space-y-5 px-5 pb-5">
        <div className="grid grid-cols-[auto_1fr_auto] items-end gap-3">
          <AssetLogo symbol={symbol} size={40} />
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">¿Qué activo?</span>
            <select value={symbol} onChange={(e) => setSymbol(e.target.value)} className="input">
              {options.map((s) => (
                <option key={s} value={s}>
                  {ASSETS.find((a) => a.symbol === s)?.name} ({s})
                </option>
              ))}
            </select>
          </label>
          <Segmented
            value={side}
            onChange={setSide}
            options={[
              { value: "BUY", label: <span className={side === "BUY" ? "text-bull" : ""}>COMPRA</span> },
              { value: "SELL", label: <span className={side === "SELL" ? "text-bear" : ""}>VENTA</span> },
            ]}
          />
        </div>

        {q && (
          <div className="flex items-center justify-between rounded-md border border-line-soft bg-canvas px-4 py-3 text-sm">
            <span className="text-xs text-muted" title={QUALITY_HUMAN[q.quality].hint}>
              Precio de entrada · {QUALITY_HUMAN[q.quality].label.toLowerCase()}
            </span>
            <span className="flex items-center gap-2">
              <FlashPrice value={q.price} decimals={q.decimals} symbol={symbol} className="font-semibold" />
              <Change value={q.change1d} digits={1} className="text-xs" />
            </span>
          </div>
        )}

        <label className="block">
          <span className="mb-1.5 flex justify-between text-xs font-medium text-muted">
            ¿Qué parte de tu cartera? <span className="num text-fg">{alloc}%</span>
          </span>
          <input type="range" min={1} max={50} value={alloc} onChange={(e) => setAlloc(Number(e.target.value))} className="w-full accent-brand" />
        </label>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-muted">¿Durante cuánto tiempo?</span>
          <Segmented
            value={horizon}
            onChange={setHorizon}
            options={[
              { value: "INTRADAY", label: "Horas", title: "Corto plazo (intradía)" },
              { value: "SWING", label: "Días/semanas", title: "Swing" },
              { value: "LONG_TERM", label: "Meses", title: "Largo plazo" },
            ]}
          />
        </div>

        <label className="block">
          <span className="mb-1.5 flex justify-between text-xs font-medium text-muted">
            Tu idea en pocas palabras <span className={cn("num", thesis.length > 260 ? "text-warn" : "text-dim")}>{thesis.length}/280</span>
          </span>
          <textarea value={thesis} onChange={(e) => setThesis(e.target.value.slice(0, 280))} rows={3} placeholder="¿Por qué crees que subirá o bajará? ¿Cuándo te saldrías?" className="input h-auto resize-none py-2.5 text-[15px] leading-relaxed" />
        </label>

        <label className="flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} className="accent-brand" />
          Añadir también a mi cartera simulada
        </label>

        <div className="flex items-start gap-3 rounded-md border border-line-soft p-4 text-xs leading-relaxed text-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-dim" />
          El precio de entrada lo pone la plataforma con el último precio del mercado, así nadie puede hacer trampas. Lo que publiques no se puede borrar, solo cerrar.
        </div>
        <Disclaimer compact />

        <div className="flex justify-end gap-2">
          <button onClick={closeNewTrade} className="btn">
            Cancelar
          </button>
          <button onClick={submit} disabled={busy || thesis.trim().length < 5} className={cn("btn btn-primary", side === "SELL" && "border-bear bg-bear hover:border-bear-strong hover:bg-bear-strong")}>
            Publicar como @{handle}
          </button>
        </div>
      </div>
    </Modal>
  );
}
