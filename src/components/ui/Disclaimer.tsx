import { ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export function Disclaimer({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div className={cn("flex items-start gap-2 rounded-md border border-warn/20 bg-warn/[0.06] p-2.5 text-[11px] leading-relaxed text-muted", className)}>
      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warn" />
      <p>
        <strong className="text-fg">Aviso legal:</strong> contenido informativo y educativo, no constituye asesoramiento financiero ni recomendación de inversión.
        {!compact &&
          " Las carteras marcadas como SIMULADA usan precios de mercado verificados por la plataforma sin dinero real; las AUTO-REPORTADAS no están auditadas. Rentabilidades pasadas no garantizan resultados futuros. Invertir conlleva riesgo de pérdida de capital."}
      </p>
    </div>
  );
}

export function PortfolioTypeBadge({ type }: { type: "SIMULATED" | "SELF_REPORTED" }) {
  return type === "SIMULATED" ? (
    <span title="Paper trading con precios verificados por la plataforma" className="inline-flex h-5 items-center rounded border border-brand/30 bg-brand/10 px-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#60a5fa]">
      Cartera simulada
    </span>
  ) : (
    <span title="Operaciones declaradas por el usuario, no auditadas" className="inline-flex h-5 items-center rounded border border-warn/30 bg-warn/10 px-1.5 text-[10px] font-semibold uppercase tracking-wider text-warn">
      Auto-reportada
    </span>
  );
}
