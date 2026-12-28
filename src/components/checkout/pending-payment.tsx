"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { customerApi } from "@/lib/customer-api";
import { queryKeys } from "@/lib/query/keys";
import type { Payment } from "@/types/api";

const POLL_EVERY_MS = 4_000;
const GIVE_UP_AFTER_MS = 2 * 60_000;

/** Waits for the API to hear from the payment provider. The API decides; this only asks. */
export function PendingPayment({ paymentId, onSettled }: { paymentId: string; onSettled: (payment: Payment) => void }) {
  const [waiting, setWaiting] = useState(true);
  const payments = useQuery({
    queryKey: [...queryKeys.payments.all, "pending", paymentId],
    queryFn: ({ signal }) => customerApi.listPayments({ page: 1 }, signal),
    refetchInterval: waiting ? POLL_EVERY_MS : false,
    staleTime: 0,
  });
  const payment = payments.data?.data.find((item) => item.id === paymentId);
  const decided = payment && payment.status !== "PENDING" && payment.status !== "CREATED" ? payment : undefined;

  const settle = useEffectEvent((result: Payment) => onSettled(result));
  useEffect(() => {
    if (decided) settle(decided);
  }, [decided]);

  useEffect(() => {
    const timer = setTimeout(() => setWaiting(false), GIVE_UP_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section role="status" className="max-w-md">
      {waiting && <Loader2 aria-hidden className="mb-5 size-8 animate-spin text-caramel" />}
      <h1 className="text-3xl font-bold tracking-tight">
        {waiting ? "Confirming your payment" : "Still waiting for your payment"}
      </h1>
      <p className="mt-4 text-muted-foreground">
        {waiting
          ? "This can take a minute. Please don't pay again."
          : "Your bank or UPI app is taking longer than usual. Please don't pay again: your membership will start by itself once the payment is confirmed, and we'll email you."}
      </p>
      {!waiting && (
        <Button asChild variant="outline" className="mt-6">
          <Link href="/payments">See your payments</Link>
        </Button>
      )}
    </section>
  );
}
