"use client";
// Cabecera de página traducida (para páginas de servidor).
import type { TKey } from "@/lib/i18n";
import { useT } from "@/components/providers/Session";
import { PageHeader } from "./PageHeader";

export function TPageHeader({ title, subtitle }: { title: TKey; subtitle: TKey }) {
  const t = useT();
  return <PageHeader title={t(title)} subtitle={t(subtitle)} />;
}
