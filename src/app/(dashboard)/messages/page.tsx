import type { Metadata } from "next";
import { Suspense } from "react";
import { MessagesView } from "@/components/network/Messages";

export const metadata: Metadata = { title: "Mensajes" };

export default function MessagesPage() {
  return (
    <Suspense>
      <MessagesView />
    </Suspense>
  );
}
