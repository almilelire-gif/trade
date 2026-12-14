import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({ icon: Icon, title, body, className, children }: { icon: LucideIcon; title: string; body?: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 px-6 py-10 text-center", className)}>
      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-elevated">
        <Icon className="h-4 w-4 text-dim" />
      </div>
      <p className="text-sm font-medium text-fg">{title}</p>
      {body && <p className="max-w-xs text-xs text-muted">{body}</p>}
      {children}
    </div>
  );
}
