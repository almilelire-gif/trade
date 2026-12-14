"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { UIStateProvider } from "./UIState";
import { UserStateProvider } from "./UserState";
import { ToastProvider } from "./Toaster";

export function AppProviders({ children }: { children: React.ReactNode }) {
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
      <UserStateProvider>
        <UIStateProvider>
          <ToastProvider>{children}</ToastProvider>
        </UIStateProvider>
      </UserStateProvider>
    </QueryClientProvider>
  );
}
