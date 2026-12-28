"use client";

import { CreditCard } from "lucide-react";
import Link from "next/link";
import { Details, ExpandableRow } from "@/components/expandable-row";
import { EmptyState } from "@/components/feedback/empty-state";
import { PagedList } from "@/components/paged-list";
import { Button } from "@/components/ui/button";
import { customerApi } from "@/lib/customer-api";
import { formatDate, formatDateTime } from "@/lib/formatters/date";
import { formatPaise } from "@/lib/formatters/money";
import { paymentStatusLabels, refundStatusLabels } from "@/lib/labels";
import { queryKeys } from "@/lib/query/keys";
import type { Payment, Refund } from "@/types/api";

export function PaymentHistory() {
  return (
    <PagedList
      label="Your payments"
      queryKey={queryKeys.payments.list}
      load={customerApi.listPayments}
      empty={
        <EmptyState
          icon={CreditCard}
          title="No payments yet"
          action={
            <Button asChild variant="outline">
              <Link href="/plans">See memberships</Link>
            </Button>
          }
        />
      }
    >
      {(payment) => <PaymentRow payment={payment} />}
    </PagedList>
  );
}

function PaymentRow({ payment }: { payment: Payment }) {
  const latestRefund = payment.refunds[0];
  return (
    <ExpandableRow
      title={`${payment.subscription.plan.name}, ${formatPaise(payment.amountPaise)}`}
      detail={formatDate(payment.createdAt)}
      aside={
        latestRefund && payment.status === "SUCCEEDED"
          ? `Refund: ${refundStatusLabels[latestRefund.status].toLowerCase()}`
          : paymentStatusLabels[payment.status]
      }
    >
      <Details
        rows={[
          ["Status", paymentStatusLabels[payment.status]],
          ["Started", formatDateTime(payment.createdAt)],
          ...(payment.verifiedAt ? [["Confirmed", formatDateTime(payment.verifiedAt)] as [string, string]] : []),
          ...(payment.method ? [["Paid with", payment.method.toUpperCase()] as [string, string]] : []),
          ["Reference", <span key="id" className="font-mono text-xs select-all">{payment.id}</span>],
        ]}
      />
      {payment.refunds.map((refund) => (
        <RefundProgress key={refund.id} refund={refund} />
      ))}
    </ExpandableRow>
  );
}

export function RefundProgress({ refund }: { refund: Refund }) {
  // Until it is approved the amount is only an estimate: using credits changes it.
  const isEstimate = refund.status === "REQUESTED";
  return (
    <section aria-label="Refund" className="mt-5 rounded-lg border bg-card p-4 text-sm">
      <p className="font-semibold">Refund: {refundStatusLabels[refund.status].toLowerCase()}</p>
      <div className="mt-3">
        <Details
          rows={[
            ...(refund.status === "REJECTED"
              ? []
              : [[isEstimate ? "Estimate" : "Amount", formatPaise(refund.amountPaise)] as [string, string]]),
            ["Requested", formatDateTime(refund.createdAt)],
            ...(refund.reviewedAt ? [["Reviewed", formatDateTime(refund.reviewedAt)] as [string, string]] : []),
            ...(refund.processedAt ? [["Sent", formatDateTime(refund.processedAt)] as [string, string]] : []),
            ...(refund.reason ? [["Reason", refund.reason] as [string, string]] : []),
            ...(refund.reviewNote ? [["Our reply", refund.reviewNote] as [string, string]] : []),
          ]}
        />
      </div>
      {refund.status === "FAILED" && (
        <p className="mt-3 text-muted-foreground">Your refund is approved but is taking longer. You don&apos;t need to do anything.</p>
      )}
    </section>
  );
}
