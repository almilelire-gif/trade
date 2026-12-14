import { ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export function Disclaimer({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div className={cn("flex items-start gap-3 rounded-xl bg-warn/[0.06] p-4 text-xs leading-relaxed text-muted", className)}>
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
      <p>
        <strong className="text-fg">Importante:</strong> esto es información y aprendizaje, no un consejo de inversión.
        {!compact &&
          " Las “carteras simuladas” usan precios reales del mercado pero sin dinero real; las “declaradas por el usuario” no están verificadas. Que algo haya ido bien en el pasado no garantiza nada en el futuro, e invertir puede hacerte perder dinero."}
      </p>
    </div>
  );
}

export function PortfolioTypeBadge({ type }: { type: "SIMULATED" | "SELF_REPORTED" }) {
  return type === "SIMULATED" ? (
    <span title="Paper trading con precios verificados por la plataforma" className="inline-flex h-6 items-center rounded-full bg-brand/10 px-2.5 text-[11px] font-medium text-blue-400">
      Cartera simulada
    </span>
  ) : (
    <span title="Operaciones declaradas por el usuario, no auditadas" className="inline-flex h-6 items-center rounded-full bg-warn/10 px-2.5 text-[11px] font-medium text-amber-400">
      Declarada por el usuario
    </span>
  );
}
