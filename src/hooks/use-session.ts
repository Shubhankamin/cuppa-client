"use client";

import { useSyncExternalStore } from "react";
import { session } from "@/lib/auth";
import { INITIAL_SESSION, type SessionState } from "@/lib/auth/session";

export function useSession(): SessionState {
  return useSyncExternalStore(session.subscribe, session.getState, () => INITIAL_SESSION);
}
