"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { customerApi } from "@/lib/customer-api";
import { formatPaise } from "@/lib/formatters/money";
import { CheckoutClosedError } from "@/lib/payments/gateway";
import { mockCheckoutStore } from "@/lib/payments/mock";

/** Development only: stands in for the payment provider's window. No money moves. */
export function MockCheckoutDialog() {
  const current = useSyncExternalStore(mockCheckoutStore.subscribe, mockCheckoutStore.get, () => null);
  const [busy, setBusy] = useState(false);
  if (!current) return null;

  async function finish(outcome: "success" | "failure") {
    if (!current) return;
    setBusy(true);
    try {
      current.finish(await customerApi.mockCheckout(current.checkout.orderId, outcome));
    } catch (error) {
      current.fail(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && current.fail(new CheckoutClosedError())}>
      <DialogContent className="gap-5 p-6">
        <DialogTitle className="text-lg font-semibold">Test payment</DialogTitle>
        <DialogDescription>
          This is a development checkout for {formatPaise(current.checkout.amountPaise)}. No money will be taken.
        </DialogDescription>
        <Button size="lg" disabled={busy} onClick={() => void finish("success")}>
          Pay successfully
        </Button>
        <Button size="lg" variant="outline" disabled={busy} onClick={() => void finish("failure")}>
          Make the payment fail
        </Button>
      </DialogContent>
    </Dialog>
  );
}
