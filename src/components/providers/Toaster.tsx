"use client";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { BellRing, CheckCircle2, AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "info" | "success" | "alert" | "error";
interface Toast {
  id: number;
  title: string;
  body?: string;
  tone: Tone;
  onClick?: () => void;
}

interface Ctx {
  toast(t: Omit<Toast, "id">): void;
}
const ToastCtx = createContext<Ctx>({ toast: () => undefined });

let counter = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setItems((x) => x.filter((t) => t.id !== id)), []);
  const toast = useCallback(
    (t: Omit<Toast, "id">) => {
      const id = ++counter;
      setItems((x) => [...x.slice(-3), { ...t, id }]);
      setTimeout(() => dismiss(id), t.tone === "alert" ? 9000 : 4500);
    },
    [dismiss],
  );
  const value = useMemo(() => ({ toast }), [toast]);
  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-20 right-3 z-[80] flex w-[min(360px,calc(100vw-24px))] flex-col gap-2 md:bottom-4" aria-live="polite">
        {items.map((t) => {
          const Icon = t.tone === "alert" ? BellRing : t.tone === "error" ? AlertTriangle : CheckCircle2;
          return (
            <div
              key={t.id}
              role="status"
              onClick={() => {
                t.onClick?.();
                dismiss(t.id);
              }}
              className={cn(
                "pointer-events-auto flex animate-fade-in cursor-pointer items-start gap-3 rounded-lg border bg-elevated/95 p-3 shadow-2xl shadow-black/50 backdrop-blur",
                t.tone === "alert" ? "border-warn/40" : t.tone === "error" ? "border-bear/40" : "border-line",
              )}
            >
              <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", t.tone === "alert" ? "text-warn" : t.tone === "error" ? "text-bear" : "text-bull")} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-fg">{t.title}</p>
                {t.body && <p className="mt-0.5 line-clamp-2 text-xs text-muted">{t.body}</p>}
              </div>
              <button
                aria-label="Cerrar"
                className="text-dim hover:text-fg"
                onClick={(e) => {
                  e.stopPropagation();
                  dismiss(t.id);
                }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
