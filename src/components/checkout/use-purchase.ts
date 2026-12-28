"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { isApiError } from "@/lib/api/errors";
import { customerApi } from "@/lib/customer-api";
import { purchaseAttempts } from "@/lib/payments/attempts";
import { CheckoutClosedError, getPaymentGateway } from "@/lib/payments/gateway";
import { queryKeys } from "@/lib/query/keys";
import type { MembershipStatus, Payment, PaymentVerification, Purchase } from "@/types/api";

export interface CompletedPurchase {
  membershipId: string;
  status: MembershipStatus;
  planName: string;
}

export type PurchaseState =
  | { step: "plan" }
  /** The order exists; the customer reads its terms and pays. */
  | { step: "review"; purchase: Purchase; paymentFailed: boolean }
  /** The provider reported an attempt that the API has not confirmed yet. */
  | { step: "unconfirmed" }
  /** The API is waiting for the provider. */
  | { step: "pending"; paymentId: string }
  | { step: "complete"; purchase: CompletedPurchase };

/** The order has gone, so a new purchase has to be started. */
export class OrderExpiredError extends Error {}

/**
 * Buying one plan: start the order, pay, and let the API decide the outcome.
 * See docs/implementation-plan.md, section 3.
 */
export function usePurchase(userId: string, planId: string) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<PurchaseState>(() =>
    purchaseAttempts.get(userId, planId)?.result ? { step: "unconfirmed" } : { step: "plan" },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const running = useRef(false);

  // Next.js keeps this page alive when hidden. Coming back after buying should start afresh.
  useLayoutEffect(() => () => setState((now) => (now.step === "complete" ? { step: "plan" } : now)), []);

  /** One action at a time, however often a button is pressed. */
  const run = useCallback(async (action: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      if (!(cause instanceof CheckoutClosedError)) setError(cause);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  const refreshAccount = useCallback(() => {
    for (const queryKey of [queryKeys.memberships.all, queryKeys.payments.all, queryKeys.notifications.all]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  }, [queryClient]);

  const complete = useCallback(
    (purchase: CompletedPurchase) => {
      purchaseAttempts.clear(userId, planId);
      refreshAccount();
      setState({ step: "complete", purchase });
    },
    [userId, planId, refreshAccount],
  );

  const startOrder = useCallback(async () => {
    const { key } = purchaseAttempts.getOrCreate(userId, planId);
    const purchase = await customerApi.purchase(planId, key);
    // A repeated key returns the first order, which may have moved on since.
    switch (purchase.payment.status) {
      case "CREATED":
      case "FAILED":
        setState({ step: "review", purchase, paymentFailed: purchase.payment.status === "FAILED" });
        return;
      case "PENDING":
        setState({ step: "pending", paymentId: purchase.payment.id });
        return;
      case "CANCELLED":
        purchaseAttempts.clear(userId, planId);
        throw new OrderExpiredError();
      default:
        complete({
          membershipId: purchase.membership.id,
          status: purchase.membership.status,
          planName: purchase.membership.plan.name,
        });
    }
  }, [userId, planId, complete]);

  const verify = useCallback(
    async (purchase: Purchase | null) => {
      const attempt = purchaseAttempts.get(userId, planId);
      if (!attempt?.result) return setState({ step: "plan" });
      let verification: PaymentVerification;
      try {
        verification = await customerApi.verifyPayment(attempt.result);
      } catch (cause) {
        // The payment may have gone through, so never offer to pay again from here.
        setState({ step: "unconfirmed" });
        throw cause;
      }
      const { outcome, subscription } = verification;
      if (outcome === "pending") {
        purchaseAttempts.save(userId, planId, { key: attempt.key });
        setState({ step: "pending", paymentId: verification.id });
      } else if (outcome === "failed") {
        purchaseAttempts.save(userId, planId, { key: attempt.key });
        refreshAccount();
        if (purchase) setState({ step: "review", purchase, paymentFailed: true });
        else await startOrder();
      } else {
        complete({ membershipId: subscription.id, status: subscription.status, planName: subscription.plan.name });
      }
    },
    [userId, planId, complete, refreshAccount, startOrder],
  );

  const pay = useCallback(
    async (purchase: Purchase) => {
      const { key } = purchaseAttempts.getOrCreate(userId, planId);
      let result;
      try {
        result = await getPaymentGateway(purchase.checkout.provider).openCheckout(purchase.checkout);
      } catch (cause) {
        if (!isApiError(cause, "NOT_FOUND")) throw cause;
        purchaseAttempts.clear(userId, planId);
        setState({ step: "plan" });
        throw new OrderExpiredError();
      }
      purchaseAttempts.save(userId, planId, { key, result });
      await verify(purchase);
    },
    [userId, planId, verify],
  );

  /** The pending payment has been decided. */
  const settle = useCallback(
    (payment: Payment) => {
      if (payment.status === "FAILED" || payment.status === "CANCELLED") {
        refreshAccount();
        void run(startOrder);
        return;
      }
      const { id, status, plan } = payment.subscription;
      complete({ membershipId: id, status, planName: plan.name });
    },
    [complete, refreshAccount, run, startOrder],
  );

  return {
    state,
    busy,
    error,
    start: () => run(startOrder),
    pay: (purchase: Purchase) => run(() => pay(purchase)),
    checkPayment: () => run(() => verify(null)),
    settle,
  };
}
