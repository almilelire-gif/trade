"use client";
// Publicar operación (paper trading verificado): el precio de entrada lo fija el servidor.
import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { useUI } from "@/components/providers/UIState";
import { useUser } from "@/components/providers/UserState";
import { useToast } from "@/components/providers/Toaster";
import { postJSON, useMarket } from "@/hooks/queries";
import { ASSETS } from "@/lib/assets";
import type { TradeHorizon, TradePost, TradeSide } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";
import { Segmented } from "@/components/ui/Segmented";
import { QualityBadge } from "@/components/ui/Badge";
import { FlashPrice, Change } from "@/components/ui/Price";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { cn } from "@/lib/utils";

export function NewTradeModal() {
  const { newTrade, closeNewTrade } = useUI();
  const { handle, openPaper } = useUser();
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
      const { trade } = await postJSON<{ trade: TradePost }>("/api/trades", { username: handle, symbol, side, allocationPct: alloc, thesis, horizon });
      if (mirror) openPaper({ symbol, side, entryPrice: trade.entryPrice, notional: Math.round(alloc * 100), copiedFrom: handle });
      await Promise.all(["trades", "leaderboard", "trader", "asset"].map((k) => qc.invalidateQueries({ queryKey: [k] })));
      toast({ tone: "success", title: `Operación publicada: ${side === "BUY" ? "COMPRA" : "VENTA"} ${symbol}`, body: `Entrada verificada a ${trade.entryPrice.toFixed(2)}.` });
      closeNewTrade();
    } catch (e) {
      toast({ tone: "error", title: "No se pudo publicar", body: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={!!newTrade} onClose={closeNewTrade} title="Publicar operación">
      <div className="space-y-4 p-4">
        <div className="grid grid-cols-[1fr_auto] items-end gap-3">
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-muted">Activo</span>
            <select value={symbol} onChange={(e) => setSymbol(e.target.value)} className="input num">
              {options.map((s) => (
                <option key={s} value={s}>
                  {s} — {ASSETS.find((a) => a.symbol === s)?.name}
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
          <div className="flex items-center justify-between rounded-md border border-line bg-canvas px-3 py-2 text-sm">
            <span className="text-xs text-muted">Precio de entrada (mercado)</span>
            <span className="flex items-center gap-2">
              <FlashPrice value={q.price} decimals={q.decimals} className="font-semibold" />
              <Change value={q.change1d} className="text-xs" />
              <QualityBadge quality={q.quality} source={q.source} />
            </span>
          </div>
        )}

        <label className="block">
          <span className="mb-1 flex justify-between text-[11px] font-medium text-muted">
            % de cartera asignado <span className="num text-fg">{alloc}%</span>
          </span>
          <input type="range" min={1} max={50} value={alloc} onChange={(e) => setAlloc(Number(e.target.value))} className="w-full accent-brand" />
        </label>

        <div>
          <span className="mb-1 block text-[11px] font-medium text-muted">Horizonte temporal</span>
          <Segmented
            value={horizon}
            onChange={setHorizon}
            options={[
              { value: "INTRADAY", label: "Intradía" },
              { value: "SWING", label: "Swing" },
              { value: "LONG_TERM", label: "Largo plazo" },
            ]}
          />
        </div>

        <label className="block">
          <span className="mb-1 flex justify-between text-[11px] font-medium text-muted">
            Tesis <span className={cn("num", thesis.length > 260 ? "text-warn" : "text-dim")}>{thesis.length}/280</span>
          </span>
          <textarea value={thesis} onChange={(e) => setThesis(e.target.value.slice(0, 280))} rows={3} placeholder="¿Por qué entras? Catalizador, nivel de invalidación, objetivo…" className="input h-auto resize-none py-2" />
        </label>

        <label className="flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} className="accent-brand" />
          Añadir también a mi cartera virtual
        </label>

        <div className="flex items-start gap-2 rounded-md border border-brand/20 bg-brand/[0.06] p-2.5 text-[11px] text-muted">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
          El precio de entrada lo fija la plataforma con el último precio de mercado (paper trading verificado). Las operaciones publicadas no se pueden borrar, solo cerrar.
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
