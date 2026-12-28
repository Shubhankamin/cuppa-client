"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { ErrorState } from "@/components/feedback/error-state";
import { EmptyState } from "@/components/feedback/empty-state";
import { LoadingList } from "@/components/feedback/loading-list";
import { FormError } from "@/components/forms/form-error";
import { SubmitButton } from "@/components/forms/submit-button";
import { RefundProgress } from "@/components/history/payment-history";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { isApiError } from "@/lib/api/errors";
import { showFormError } from "@/lib/api/form-errors";
import { customerApi } from "@/lib/customer-api";
import { formatDateTime } from "@/lib/formatters/date";
import { formatPaise } from "@/lib/formatters/money";
import { queryKeys } from "@/lib/query/keys";
import { refundSchema, type RefundValues } from "@/schemas/account";
import type { Refund } from "@/types/api";

export function RefundRequest({ membershipId }: { membershipId: string }) {
  const [requested, setRequested] = useState<Refund | null>(null);
  const quote = useQuery({
    queryKey: queryKeys.memberships.refundQuote(membershipId),
    queryFn: ({ signal }) => customerApi.getRefundQuote(membershipId, signal),
    // Redeeming a drink changes it, so never show an old one.
    staleTime: 0,
    gcTime: 0,
  });

  if (requested) {
    return (
      <div role="status">
        <p className="text-lg font-semibold">We&apos;ve got your request</p>
        <p className="mt-2 text-muted-foreground">
          We&apos;ll review it and email you. You can keep using your credits until then, which lowers the refund.
        </p>
        <RefundProgress refund={requested} />
        <Button asChild variant="outline" className="mt-6">
          <Link href="/payments">Follow it in your payments</Link>
        </Button>
      </div>
    );
  }
  if (quote.isPending) return <LoadingList label="Checking your refund" />;
  if (quote.isError) {
    return isApiError(quote.error, "NOT_FOUND") || isApiError(quote.error, "VALIDATION_ERROR") ? (
      <EmptyState title="We couldn't find that membership" />
    ) : (
      <ErrorState error={quote.error} title="We couldn't check your refund" onRetry={() => void quote.refetch()} />
    );
  }
  if (!quote.data.eligible) {
    return (
      <div>
        <p className="text-lg font-semibold">This membership can&apos;t be refunded</p>
        {quote.data.reason && <p className="mt-2 text-muted-foreground">{quote.data.reason}.</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/payments">See your payments</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/refund-policy">Refund policy</Link>
          </Button>
        </div>
      </div>
    );
  }

  const { amountPaise, unusedCredits, totalCredits, refundEligibleUntil } = quote.data;
  return (
    <>
      <p className="text-muted-foreground">Estimated refund today</p>
      <p className="mt-1 font-heading text-5xl font-extrabold tracking-tight">{formatPaise(amountPaise)}</p>
      <p className="mt-3 text-muted-foreground">
        For {unusedCredits} of {totalCredits} credits not used. We work out the final amount when we approve your request,
        so using more credits lowers it.
        {refundEligibleUntil && ` You can ask until ${formatDateTime(refundEligibleUntil)}.`}
      </p>
      <p className="mt-3 text-muted-foreground">Once approved, this membership ends and its credits are removed.</p>
      <RefundForm membershipId={membershipId} onRequested={setRequested} onRefused={() => void quote.refetch()} />
    </>
  );
}

function RefundForm({
  membershipId,
  onRequested,
  onRefused,
}: {
  membershipId: string;
  onRequested: (refund: Refund) => void;
  onRefused: () => void;
}) {
  const id = useId();
  const queryClient = useQueryClient();
  const form = useForm<RefundValues>({ resolver: zodResolver(refundSchema), defaultValues: { reason: "" } });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ reason }) => {
    try {
      onRequested(await customerApi.requestRefund(membershipId, reason));
      void queryClient.invalidateQueries({ queryKey: queryKeys.payments.all });
    } catch (error) {
      showFormError(form, error);
      if (isApiError(error, "UNPROCESSABLE_ENTITY")) onRefused();
    }
  });

  return (
    <form method="post" onSubmit={submit} noValidate className="mt-8 space-y-5">
      <FormError message={errors.root?.message} />
      <div className="space-y-2">
        <Label htmlFor={id}>Why would you like a refund?</Label>
        <textarea
          id={id}
          rows={4}
          maxLength={500}
          aria-invalid={errors.reason ? true : undefined}
          aria-describedby={errors.reason ? `${id}-error` : undefined}
          className="w-full rounded-lg border border-input bg-card px-3 py-2 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
          {...form.register("reason")}
        />
        {errors.reason && (
          <p id={`${id}-error`} className="text-sm text-destructive">
            {errors.reason.message}
          </p>
        )}
      </div>
      <SubmitButton pending={isSubmitting}>Request refund</SubmitButton>
    </form>
  );
}
