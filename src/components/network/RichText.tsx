"use client";
// Texto de publicaciones y mensajes: $TICKER abre la ficha del activo,
// @usuario enlaza al perfil y las URL se convierten en enlaces.
import { Fragment } from "react";
import Link from "next/link";
import { ASSET_MAP } from "@/lib/assets";
import { useUI } from "@/components/providers/UIState";

const TOKEN = /(\$[A-Za-z][A-Za-z0-9.]{0,9}|@[a-z0-9_]{3,20}|https?:\/\/[^\s]+)/g;

export function RichText({ text }: { text: string }) {
  const { openAsset } = useUI();
  const parts = text.split(TOKEN);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
        if (part.startsWith("$")) {
          const sym = part.slice(1).toUpperCase().replace(/\.$/, "");
          if (!ASSET_MAP[sym]) return <Fragment key={i}>{part}</Fragment>;
          return (
            <button
              key={i}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                openAsset(sym);
              }}
              className="font-medium text-brand-text hover:underline"
            >
              ${sym}
            </button>
          );
        }
        if (part.startsWith("@"))
          return (
            <Link key={i} href={`/trader/${part.slice(1)}`} onClick={(e) => e.stopPropagation()} className="text-brand-text hover:underline">
              {part}
            </Link>
          );
        return (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" onClick={(e) => e.stopPropagation()} className="break-all text-brand-text hover:underline">
            {part.replace(/^https?:\/\//, "").slice(0, 40)}
            {part.replace(/^https?:\/\//, "").length > 40 ? "…" : ""}
          </a>
        );
      })}
    </>
  );
}
