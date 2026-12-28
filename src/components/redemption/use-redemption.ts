"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { isApiError } from "@/lib/api/errors";
import { customerApi } from "@/lib/customer-api";
import { queryKeys } from "@/lib/query/keys";
import type { RedemptionToken, RedemptionTokenStatus } from "@/types/api";

export type RedemptionState =
  | { step: "idle" }
  | { step: "issuing" }
  /** The only state that holds the token. Every other state drops it. */
  | { step: "showing"; code: RedemptionToken; endsAt: number }
  /** Time is up here, but only the API knows if a barista scanned it at the last moment. */
  | { step: "checking"; id: string }
  | { step: "used"; redemption: NonNullable<RedemptionTokenStatus["redemption"]> }
  | { step: "expired" }
  | { step: "replaced" }
  | { step: "refused"; error: unknown };

const POLL_EVERY_MS = 3_000;
const POLL_WHEN_LIMITED_MS = 15_000;

/** One QR code from request to result. See docs/implementation-plan.md, section 4. */
export function useRedemption() {
  const queryClient = useQueryClient();
  const [state, setState] = useState<RedemptionState>({ step: "idle" });
  /** The API has not answered lately, so the state on screen may be old. */
  const [unreachable, setUnreachable] = useState(false);
  const visit = useRef(0);
  const checkNow = useRef<() => void>(() => {});

  // Leaving the page drops the token at once, and ignores one that is still on its way.
  // Next.js keeps hidden pages alive, so unmounting alone would not do it.
  useLayoutEffect(
    () => () => {
      visit.current += 1;
      setState({ step: "idle" });
      setUnreachable(false);
    },
    [],
  );

  const issue = useCallback(async () => {
    // Counting visits also ignores a second tap: only the latest request may show a code.
    const thisVisit = ++visit.current;
    setState({ step: "issuing" });
    setUnreachable(false);
    try {
      const code = await customerApi.issueRedemptionToken();
      if (thisVisit !== visit.current) return;
      // Counted from now, not from expiresAt, so a phone with a wrong clock does not matter.
      setState({ step: "showing", code, endsAt: Date.now() + code.ttlSeconds * 1000 });
    } catch (error) {
      if (thisVisit === visit.current) setState({ step: "refused", error });
    }
  }, []);

  const id = state.step === "showing" ? state.code.id : state.step === "checking" ? state.id : null;

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let asking = false;

    async function check(tokenId: string) {
      // One question at a time, and none while the customer is not looking.
      if (asking || document.visibilityState === "hidden") return;
      clearTimeout(timer);
      asking = true;
      let wait = POLL_EVERY_MS;
      try {
        const token = await customerApi.getRedemptionToken(tokenId, controller.signal);
        if (controller.signal.aborted) return;
        setUnreachable(false);
        if (token.status === "CONSUMED" && token.redemption) {
          setState({ step: "used", redemption: token.redemption });
          for (const { all } of [queryKeys.memberships, queryKeys.redemptions, queryKeys.notifications]) {
            void queryClient.invalidateQueries({ queryKey: all });
          }
          return;
        }
        if (token.status === "EXPIRED") return setState({ step: "expired" });
        if (token.status === "REVOKED") return setState({ step: "replaced" });
      } catch (error) {
        if (controller.signal.aborted) return;
        if (isApiError(error, "RATE_LIMITED")) wait = POLL_WHEN_LIMITED_MS;
        setUnreachable(true);
      } finally {
        asking = false;
      }
      timer = setTimeout(() => void check(tokenId), wait);
    }

    checkNow.current = () => void check(id);
    timer = setTimeout(checkNow.current, POLL_EVERY_MS);
    const onVisible = () => checkNow.current();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      checkNow.current = () => {};
    };
  }, [id, queryClient]);

  /** The countdown ended: hide the code and ask the API what became of it. */
  const timeUp = useCallback(() => {
    setState((now) => (now.step === "showing" ? { step: "checking", id: now.code.id } : now));
    checkNow.current();
  }, []);

  const cancel = useCallback(async () => {
    const thisVisit = visit.current;
    try {
      const { cancelled } = await customerApi.cancelRedemptionToken();
      if (thisVisit !== visit.current) return;
      if (cancelled > 0) setState({ step: "idle" });
      // Nothing to cancel: it was scanned, or ran out, a moment ago.
      else checkNow.current();
    } catch {
      setUnreachable(true);
    }
  }, []);

  return { state, unreachable, issue, timeUp, cancel };
}
