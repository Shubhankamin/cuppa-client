"use client";

import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useEffect } from "react";
import { session } from "@/lib/auth";

/** Connects this tab to the session, and drops cached data as soon as the person changes. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const disconnect = session.connect();
    let userId = session.getState().user?.id;
    const unsubscribe = session.subscribe(() => {
      const next = session.getState().user?.id;
      if (userId && next !== userId) queryClient.clear();
      userId = next;
    });
    void session.restore({ onlyIfHinted: true });
    return () => {
      unsubscribe();
      disconnect();
    };
  }, [queryClient]);

  return children;
}
