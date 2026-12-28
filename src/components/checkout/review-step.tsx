"use client";

import { useId, useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { SubmitButton } from "@/components/forms/submit-button";
import { businessRules } from "@/config/business-rules";
import { formatPaise } from "@/lib/formatters/money";
import type { Purchase } from "@/types/api";
import { OrderSummary } from "./order-summary";

export function ReviewStep({
  purchase,
  paymentFailed,
  busy,
  error,
  onPay,
}: {
  purchase: Purchase;
  paymentFailed: boolean;
  busy: boolean;
  error: string | undefined;
  onPay: () => void;
}) {
  const id = useId();
  const [accepted, setAccepted] = useState(false);
  const [reminder, setReminder] = useState(false);
  const { membership, payment, refundPolicy } = purchase;

  return (
    <form
      noValidate
      className="max-w-lg"
      onSubmit={(event) => {
        event.preventDefault();
        if (accepted) onPay();
        else {
          setReminder(true);
          document.getElementById(id)?.focus();
        }
      }}
    >
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Review and pay</h1>
      {paymentFailed && !error && (
        <div className="mb-6">
          <FormError message="That payment didn't go through, and your membership hasn't started. You can try again." />
        </div>
      )}
      <h2 className="mb-3 text-lg font-semibold">{membership.plan.name} membership</h2>
      <OrderSummary
        amountPaise={payment.amountPaise}
        credits={membership.creditsGranted}
        durationDays={membership.durationDays}
      />

      <h2 className="mt-8 mb-2 text-lg font-semibold">Refund terms</h2>
      <p>{refundPolicy.terms}</p>
      <h2 className="mt-6 mb-2 text-lg font-semibold">Using your credits</h2>
      <p>
        Up to {businessRules.maxDrinksPerDay} drinks a day, and {businessRules.maxDrinksPerCafePerDay} a day at the same
        café. Unused credits expire with the membership.
      </p>

      <label htmlFor={id} className="mt-8 flex cursor-pointer items-start gap-3 rounded-lg border bg-card p-4">
        <input
          id={id}
          type="checkbox"
          checked={accepted}
          aria-invalid={reminder && !accepted ? true : undefined}
          aria-describedby={reminder && !accepted ? `${id}-error` : undefined}
          onChange={(event) => setAccepted(event.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-espresso"
        />
        <span>I&apos;ve read the refund terms and how credits work.</span>
      </label>
      {reminder && !accepted && (
        <p id={`${id}-error`} className="mt-2 text-sm text-destructive">
          Please confirm this before you pay.
        </p>
      )}

      <div className="mt-6 space-y-4">
        <FormError message={error} />
        <SubmitButton pending={busy}>Pay {formatPaise(payment.amountPaise)}</SubmitButton>
      </div>
    </form>
  );
}
