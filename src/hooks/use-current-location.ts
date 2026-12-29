"use client";

import { useCallback, useRef, useState } from "react";
import type { Coordinates } from "@/lib/nearby";

export type LocationProblem = "denied" | "unavailable" | "timeout" | "unsupported";

export interface CurrentLocation extends Coordinates {
  /** How far off the position may be, in metres. */
  accuracy: number;
}

interface State {
  position: CurrentLocation | null;
  locating: boolean;
  problem: LocationProblem | null;
}

const NOTHING: State = { position: null, locating: false, problem: null };
const PROBLEMS: Record<number, LocationProblem> = { 1: "denied", 2: "unavailable", 3: "timeout" };

/**
 * The customer's position, asked for only when `locate` is called. It stays in this component's
 * memory: never stored, logged, put in the address or sent anywhere.
 */
export function useCurrentLocation() {
  const [state, setState] = useState<State>(NOTHING);
  /** The request being waited for. An answer to any other one is ignored. */
  const pending = useRef<symbol | null>(null);

  const locate = useCallback(({ fresh = false, onFound }: { fresh?: boolean; onFound?: () => void } = {}) => {
    if (pending.current) return;
    if (!navigator.geolocation) {
      setState((current) => ({ ...current, problem: "unsupported" }));
      return;
    }
    const request = Symbol();
    pending.current = request;
    setState((current) => ({ ...current, locating: true, problem: null }));

    const finish = (change: Partial<State>) => {
      if (pending.current !== request) return;
      pending.current = null;
      setState((current) => ({ ...current, locating: false, ...change }));
      if (change.position) onFound?.();
    };
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude, accuracy } }) => finish({ position: { latitude, longitude, accuracy } }),
      ({ code }) => finish({ problem: PROBLEMS[code] ?? "unavailable" }),
      // Finding a café needs a neighbourhood, not a doorstep, so GPS is not worth the wait or the battery.
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: fresh ? 0 : 5 * 60_000 },
    );
  }, []);

  const clear = useCallback(() => {
    pending.current = null;
    setState(NOTHING);
  }, []);

  return { ...state, locate, clear };
}
