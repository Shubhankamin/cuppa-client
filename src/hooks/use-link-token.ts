"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Reads `?token=` from an emailed link and removes it from the address bar at once, so it
 * is not left in the history or copied with the address. Undefined until read; null if absent.
 */
export function useLinkToken(): string | null | undefined {
  const [token, setToken] = useState<string | null>();
  const hasRead = useRef(false);

  useEffect(() => {
    if (hasRead.current) return;
    hasRead.current = true;
    const value = new URLSearchParams(window.location.search).get("token");
    if (value) window.history.replaceState(null, "", window.location.pathname);
    setToken(value);
  }, []);

  return token;
}
