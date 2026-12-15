"use client";
// Stream cronológico inverso con pausa/reanudar y contador "X nuevas
// actualizaciones" (no salta el scroll mientras lees).
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Pause, Play, Search, Inbox } from "lucide-react";
import { useFeed, useMarket } from "@/hooks/queries";
import { useUser } from "@/components/providers/UserState";
import { useSession } from "@/components/providers/Session";
import type { FeedItem } from "@/lib/types";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";
import { SectionHeader } from "@/components/ui/PageHeader";
import { FeedCard } from "./FeedCard";
import { FeedFilters } from "./FeedFilters";
import { applyFeedFilter, type FeedFilter } from "./feedFilters";

export function LiveFeedStream({
  className,
  dense = false,
  showSearch = false,
  initialFilter = "all",
  limit = 120,
  header = true,
  tabs,
  title = "Última hora",
  subtitle = "Noticias y redes, clasificadas automáticamente",
}: {
  className?: string;
  dense?: boolean;
  showSearch?: boolean;
  initialFilter?: FeedFilter;
  limit?: number;
  header?: boolean;
  tabs?: FeedFilter[];
  title?: string;
  subtitle?: string;
}) {
  const { data, isLoading, isError } = useFeed();
  const { map } = useMarket();
  const { watchlist } = useUser();
  const [filter, setFilter] = useState<FeedFilter>(initialFilter);
  const [search, setSearch] = useState("");
  const [paused, setPaused] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const [frozen, setFrozen] = useState<FeedItem[] | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Ajustes → Sensibilidad del filtro: oculta noticias de bajo impacto si el usuario lo pide.
  const { settings } = useSession();
  const sens = settings.feedSensitivity;
  const all = useMemo(
    () => applyFeedFilter(data?.items ?? [], filter, watchlist, search).filter((i) => sens === "all" || (sens === "medium" ? i.impact !== "low" : i.impact === "high")),
    [data, filter, watchlist, search, sens],
  );

  // Congela la lista visible si el usuario pausa o está leyendo más abajo.
  useEffect(() => {
    if ((paused || !atTop) && !frozen) setFrozen(all);
    if (!paused && atTop && frozen) setFrozen(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, atTop]);

  // Al cambiar filtro o búsqueda se muestra la lista nueva.
  useEffect(() => {
    setFrozen((f) => (f ? all : null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, search]);

  const visible = (frozen ?? all).slice(0, limit);
  const pending = useMemo(() => {
    if (!frozen) return 0;
    const ids = new Set(frozen.map((i) => i.id));
    const newest = frozen[0]?.publishedAt ?? "";
    return all.filter((i) => !ids.has(i.id) && i.publishedAt >= newest).length;
  }, [frozen, all]);

  const flush = () => {
    setFrozen(paused ? all : null);
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const highCount = useMemo(() => (data?.items ?? []).filter((i) => i.impact === "high").length, [data]);

  return (
    <section className={cn("panel flex min-h-0 flex-col", className)}>
      {header && (
        <SectionHeader
          title={title}
          subtitle={subtitle}
          right={
            <button
              onClick={() => setPaused((p) => !p)}
              className={cn("btn btn-ghost h-9 w-9 px-0", paused && "text-warn")}
              aria-pressed={paused}
              title={paused ? "Reanudar actualizaciones" : "Pausar actualizaciones"}
              aria-label={paused ? "Reanudar" : "Pausar"}
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          }
        />
      )}
      <div className="space-y-3 border-b border-line-soft px-4 pb-2.5">
        {showSearch && (
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-dim" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Busca por palabra, empresa o fuente…" className="input pl-9" />
          </label>
        )}
        <FeedFilters value={filter} onChange={setFilter} counts={{ high: highCount }} only={tabs} />
      </div>
      <div className="relative min-h-0 flex-1">
        {pending > 0 && (
          <button onClick={flush} className="absolute left-1/2 top-2 z-10 flex -translate-x-1/2 animate-fade-in items-center gap-1.5 rounded-md bg-brand px-3 py-1.5 text-xs font-medium text-white shadow-md shadow-black/40 hover:bg-brand-hover">
            <ArrowUp className="h-3.5 w-3.5" /> {pending} {pending === 1 ? "nueva actualización" : "nuevas actualizaciones"}
          </button>
        )}
        <div ref={scrollRef} onScroll={(e) => setAtTop(e.currentTarget.scrollTop < 24)} className="h-full overflow-y-auto overscroll-contain">
          {isLoading ? (
            <SkeletonRows rows={7} />
          ) : isError && !data ? (
            <EmptyState icon={Inbox} title="No se pudieron cargar las noticias" body="Reintentando automáticamente…" />
          ) : visible.length === 0 ? (
            <EmptyState icon={Inbox} title="Nada por aquí" body={filter === "watchlist" ? "Aún no hay noticias de tus favoritos. Añade activos con el corazón ♥." : "Prueba con otro filtro."} />
          ) : (
            visible.map((it) => <FeedCard key={it.id} item={it} quotes={map} dense={dense} />)
          )}
        </div>
      </div>
    </section>
  );
}
