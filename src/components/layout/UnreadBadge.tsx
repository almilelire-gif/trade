import { cn } from "@/lib/utils";

/** Burbuja con el nº de mensajes sin leer. */
export function UnreadBadge({ n, className }: { n: number; className?: string }) {
  if (!n) return null;
  return (
    <span className={cn("num absolute flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-canvas", className)}>
      {n > 99 ? "99+" : n}
    </span>
  );
}
