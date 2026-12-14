"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { UserCog } from "lucide-react";
import { useUser } from "@/components/providers/UserState";
import { Avatar } from "@/components/ui/Avatar";
import { SectionHeader } from "@/components/ui/PageHeader";

export function ProfileSettings() {
  const { handle, setHandle, hydrated, following } = useUser();
  const [value, setValue] = useState(handle);
  useEffect(() => setValue(handle), [handle]);
  const valid = /^[a-z0-9_]{3,20}$/.test(value);
  return (
    <section className="panel">
      <SectionHeader
        icon={UserCog}
        tone="slate"
        title="Tu perfil"
        subtitle="Así te verá la comunidad"
        right={
          hydrated && (
            <Link href={`/trader/${handle}`} className="text-xs font-medium text-blue-400 hover:underline">
              Ver mi perfil →
            </Link>
          )
        }
      />
      <div className="flex items-center gap-4 px-5 pb-5">
        <Avatar name={value || "?"} color="#3B82F6" size={48} />
        <div className="min-w-0 flex-1">
          <div className="flex gap-2">
            <input value={value} onChange={(e) => setValue(e.target.value.toLowerCase())} className="input num" aria-label="Nombre de usuario" />
            <button disabled={!valid || value === handle} onClick={() => setHandle(value)} className="btn h-10">
              Guardar
            </button>
          </div>
          <p className="mt-2 text-xs text-dim">
            De 3 a 20 letras, números o “_”. No hay contraseña: tu identidad se guarda en este navegador. Sigues a <span className="num">{following.length}</span> inversores.
          </p>
        </div>
      </div>
    </section>
  );
}
