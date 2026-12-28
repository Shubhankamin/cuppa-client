"use client";

import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useMemberships } from "@/hooks/use-memberships";
import { formatDate } from "@/lib/formatters/date";
import { plural } from "@/lib/plural";
import type { CompletedPurchase } from "./use-purchase";

/** Shown only after the API has confirmed the payment. Credits and dates come from the API too. */
export function PurchaseComplete({ purchase }: { purchase: CompletedPurchase }) {
  const memberships = useMemberships();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const membership = [memberships.data?.active, memberships.data?.scheduled].find(
    (item) => item?.id === purchase.membershipId,
  );
  const { title, body } = describe(purchase);
  const good = purchase.status === "ACTIVE" || purchase.status === "SCHEDULED";

  return (
    <section className="max-w-md">
      {good && <CircleCheck aria-hidden className="mb-5 size-10 text-success" strokeWidth={1.5} />}
      <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold tracking-tight outline-none">
        {title}
      </h1>
      <p className="mt-4 text-muted-foreground">{body}</p>
      {membership && good && (
        <dl className="mt-6 divide-y border-y">
          <div className="flex justify-between py-3">
            <dt className="text-muted-foreground">Credits</dt>
            <dd className="font-semibold">{plural(membership.credit?.remainingCredits ?? membership.creditsGranted, "credit")}</dd>
          </div>
          {purchase.status === "SCHEDULED" && membership.startsAt && (
            <div className="flex justify-between py-3">
              <dt className="text-muted-foreground">Starts</dt>
              <dd className="font-semibold">{formatDate(membership.startsAt)}</dd>
            </div>
          )}
          {membership.endsAt && (
            <div className="flex justify-between py-3">
              <dt className="text-muted-foreground">Ends</dt>
              <dd className="font-semibold">{formatDate(membership.endsAt)}</dd>
            </div>
          )}
          {membership.refundEligibleUntil && (
            <div className="flex justify-between py-3">
              <dt className="text-muted-foreground">Refund requests until</dt>
              <dd className="font-semibold">{formatDate(membership.refundEligibleUntil)}</dd>
            </div>
          )}
        </dl>
      )}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          {purchase.status === "ACTIVE" ? <Link href="/cafes">Find a café</Link> : <Link href="/membership">See your membership</Link>}
        </Button>
        {purchase.status === "CANCELLED" ? (
          <Button asChild size="lg" variant="outline">
            <Link href="/payments">See your payments</Link>
          </Button>
        ) : (
          <Button asChild size="lg" variant="outline">
            <Link href="/home">Go to home</Link>
          </Button>
        )}
      </div>
    </section>
  );
}

function describe({ status, planName }: CompletedPurchase): { title: string; body: string } {
  switch (status) {
    case "ACTIVE":
      return {
        title: "Your membership is active",
        body: `Your ${planName} credits are ready. Show your code at any café on Cuppa.`,
      };
    case "SCHEDULED":
      return {
        title: "Your next membership is waiting",
        body: `Your ${planName} membership starts by itself when your current one ends.`,
      };
    case "CANCELLED":
      return {
        title: "We're refunding this payment",
        body: "You already have an active membership and one waiting, so we've started a full refund. You'll see its progress in your payments.",
      };
    default:
      return { title: "This purchase is already complete", body: `You bought this ${planName} membership earlier.` };
  }
}
