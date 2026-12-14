"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { UserCog } from "lucide-react";
import { useUser } from "@/components/providers/UserState";
import { Avatar } from "@/components/ui/Avatar";

export function ProfileSettings() {
  const { handle, setHandle, hydrated, following } = useUser();
  const [value, setValue] = useState(handle);
  useEffect(() => setValue(handle), [handle]);
  const valid = /^[a-z0-9_]{3,20}$/.test(value);
  return (
    <section className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <UserCog className="h-3.5 w-3.5" /> Identidad
        </div>
        {hydrated && (
          <Link href={`/trader/${handle}`} className="text-[11px] text-[#60a5fa] hover:underline">
            Ver mi perfil público →
          </Link>
        )}
      </div>
      <div className="flex items-center gap-3 p-3">
        <Avatar name={value || "?"} color="#3B82F6" size={36} />
        <div className="min-w-0 flex-1">
          <div className="flex gap-2">
            <input value={value} onChange={(e) => setValue(e.target.value.toLowerCase())} className="input num h-8 text-xs" aria-label="Nombre de usuario" />
            <button disabled={!valid || value === handle} onClick={() => setHandle(value)} className="btn h-8">
              Guardar
            </button>
          </div>
          <p className="mt-1 text-[10px] text-dim">
            3-20 caracteres (a-z, 0-9, _). MVP sin contraseña: tu identidad vive en este navegador. Sigues a <span className="num">{following.length}</span> inversores.
          </p>
        </div>
      </div>
    </section>
  );
}
