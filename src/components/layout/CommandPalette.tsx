"use client";
// Barra de comandos global (Cmd/Ctrl+K): salta a cualquier ticker, trader o vista.
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search, ArrowRight } from "lucide-react";
import { ASSETS, SECTORS } from "@/lib/assets";
import { useUI } from "@/components/providers/UIState";
import { useLeaderboard, useMarket } from "@/hooks/queries";
import { Change } from "@/components/ui/Price";
import { AssetLogo } from "@/components/ui/AssetLogo";
import { Avatar } from "@/components/ui/Avatar";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";
import { useT } from "@/components/providers/Session";

interface Item {
  id: string;
  group: "Activos" | "Inversores" | "Ir a";
  label: string;
  hint: string;
  run(): void;
  symbol?: string;
  avatar?: string;
  username?: string;
}

export function CommandPalette() {
  const { commandOpen, setCommandOpen, openAsset } = useUI();
  const router = useRouter();
  const tr = useT();
  const { map } = useMarket();
  const { data: traders } = useLeaderboard();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (commandOpen) {
      setQ("");
      setIdx(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [commandOpen]);

  const items = useMemo<Item[]>(() => {
    const term = q.trim().toLowerCase().replace(/^\$/, "");
    const close = () => setCommandOpen(false);
    const assets: Item[] = ASSETS.filter(
      (a) => !term || a.symbol.toLowerCase().includes(term) || a.name.toLowerCase().includes(term) || a.aliases.some((x) => x.toLowerCase().includes(term)),
    )
      .sort((a, b) => Number(b.symbol.toLowerCase().startsWith(term)) - Number(a.symbol.toLowerCase().startsWith(term)))
      .slice(0, term ? 8 : 5)
      .map((a) => ({
        id: `a-${a.symbol}`,
        group: "Activos",
        label: a.name,
        hint: `${a.symbol} · ${SECTORS[a.sector].label}`,
        symbol: a.symbol,
        run: () => {
          openAsset(a.symbol);
          close();
        },
      }));
    const people: Item[] = (traders ?? [])
      .filter((t) => !term || t.username.includes(term) || t.displayName.toLowerCase().includes(term))
      .slice(0, term ? 5 : 3)
      .map((t) => ({
        id: `t-${t.username}`,
        group: "Inversores",
        label: t.displayName,
        hint: `@${t.username}`,
        avatar: t.avatarColor,
        username: t.username,
        run: () => {
          router.push(`/trader/${t.username}`);
          close();
        },
      }));
    const nav: Item[] = [...NAV, { href: "/settings", key: "nav.settings" as const, hint: "settings.subtitle" as const }].filter((n) => !term || tr(n.key).toLowerCase().includes(term)).map((n) => ({
      id: `n-${n.href}`,
      group: "Ir a",
      label: tr(n.key),
      hint: tr(n.hint),
      run: () => {
        router.push(n.href);
        close();
      },
    }));
    return [...assets, ...people, ...nav];
  }, [q, traders, openAsset, router, setCommandOpen, tr]);

  useEffect(() => setIdx(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${idx}"]`)?.scrollIntoView({ block: "nearest" });
  }, [idx]);

  if (!commandOpen) return null;

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIdx((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      items[idx]?.run();
    }
  };

  let lastGroup = "";
  return (
    <div className="fixed inset-0 z-[75] flex items-start justify-center bg-black/60 p-3 pt-[12vh]" onMouseDown={() => setCommandOpen(false)}>
      <div onMouseDown={(e) => e.stopPropagation()} className="w-full max-w-xl animate-fade-in overflow-hidden rounded-md border border-line-strong bg-surface shadow-xl shadow-black/50" role="dialog" aria-label="Búsqueda global">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="h-4 w-4 text-dim" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Busca una empresa, cripto o inversor…"
            className="h-14 flex-1 bg-transparent text-base text-fg placeholder:text-dim focus:outline-none"
            aria-label="Buscar"
          />
          <kbd className="num rounded border border-line px-1.5 text-[10px] text-dim">ESC</kbd>
        </div>
        <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-1.5">
          {!items.length && <p className="p-6 text-center text-sm text-dim">No encontramos nada para “{q}”</p>}
          {items.map((it, i) => {
            const header = it.group !== lastGroup ? it.group : null;
            lastGroup = it.group;
            const quote = it.symbol ? map[it.symbol] : undefined;
            return (
              <div key={it.id}>
                {header && <p className="px-3 pb-1.5 pt-3 text-xs font-medium text-dim">{header}</p>}
                <button
                  data-idx={i}
                  onMouseEnter={() => setIdx(i)}
                  onClick={it.run}
                  className={cn("flex w-full items-center gap-3 rounded-md px-3 py-2 text-left", i === idx ? "bg-hover" : "hover:bg-elevated")}
                >
                  {it.symbol ? (
                    <AssetLogo symbol={it.symbol} size={32} />
                  ) : it.username ? (
                    <Avatar name={it.username} size={32} />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-md bg-hover">
                      <ArrowRight className="h-4 w-4 text-dim" />
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{it.label}</span>
                    <span className="block truncate text-xs text-dim">{it.hint}</span>
                  </span>
                  <span className="flex-1" />
                  {quote && (
                    <span className="flex items-center gap-3 text-xs">
                      <span className="num text-fg">{formatPrice(quote.price, quote.decimals)}</span>
                      <Change value={quote.change1d} digits={1} className="w-14 text-right" />
                    </span>
                  )}
                  {i === idx && <CornerDownLeft className="h-3.5 w-3.5 text-dim" />}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
