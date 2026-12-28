"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { SessionProvider } from "@/components/auth/session-provider";
import { InstallSetup } from "@/components/install/install-setup";
import { Toaster } from "@/components/ui/sonner";
import { getQueryClient } from "@/lib/query/client";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      <SessionProvider>{children}</SessionProvider>
      <InstallSetup />
      <Toaster position="top-center" />
    </QueryClientProvider>
  );
}
