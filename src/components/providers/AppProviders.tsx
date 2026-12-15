"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { UIStateProvider } from "./UIState";
import { UserStateProvider } from "./UserState";
import { ToastProvider } from "./Toaster";
import { SessionProvider } from "./Session";
import type { Lang } from "@/lib/social";

export function AppProviders({ children, lang }: { children: React.ReactNode; lang: Lang }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: true,
            retry: 2,
            retryDelay: (n) => Math.min(8000, 1000 * 2 ** n),
            staleTime: 5000,
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <SessionProvider initialLang={lang}>
        <UserStateProvider>
          <UIStateProvider>
            <ToastProvider>{children}</ToastProvider>
          </UIStateProvider>
        </UserStateProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
}
