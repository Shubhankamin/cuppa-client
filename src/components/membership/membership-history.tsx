"use client";

import Link from "next/link";
import { PagedList } from "@/components/paged-list";
import { customerApi } from "@/lib/customer-api";
import { formatDate, formatDateTime } from "@/lib/formatters/date";
import { formatPaise } from "@/lib/formatters/money";
import { describeCreditChange, membershipStatusLabels } from "@/lib/labels";
import { plural } from "@/lib/plural";
import { queryKeys } from "@/lib/query/keys";

export function CreditHistory() {
  return (
    <PagedList
      label="Credit history"
      queryKey={queryKeys.memberships.credits}
      load={customerApi.listCreditTransactions}
      empty={<p className="text-sm text-muted-foreground">Credits you get and use will appear here.</p>}
    >
      {(item) => (
        <div className="flex items-start justify-between gap-4 py-4">
          <div>
            <p className="font-medium">{describeCreditChange(item)}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{formatDateTime(item.createdAt)}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-semibold">
              {item.amount > 0 ? "+" : "−"}
              {plural(Math.abs(item.amount), "credit")}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">{item.balanceAfter} left</p>
          </div>
        </div>
      )}
    </PagedList>
  );
}

export function MembershipHistory() {
  return (
    <PagedList
      label="Your memberships"
      queryKey={queryKeys.memberships.history}
      load={customerApi.listMemberships}
      empty={<p className="text-sm text-muted-foreground">Memberships you buy will appear here.</p>}
    >
      {(item) => (
        <div className="py-4">
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-medium">
              {item.plan.name}, {formatPaise(item.pricePaise)}
            </p>
            <p className="shrink-0 text-sm">{membershipStatusLabels[item.status]}</p>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {plural(item.creditsGranted, "credit")}
            {item.startsAt && item.endsAt && `, ${formatDate(item.startsAt)} to ${formatDate(item.endsAt)}`}
          </p>
          {(item.status === "ACTIVE" || item.status === "SCHEDULED") && item.refundEligibleUntil && (
            <p className="mt-1 text-sm text-muted-foreground">
              Refund requests until {formatDateTime(item.refundEligibleUntil)}.{" "}
              <Link href={`/membership/${item.id}/refund`} className="text-foreground underline underline-offset-4">
                Ask for a refund
              </Link>
            </p>
          )}
        </div>
      )}
    </PagedList>
  );
}
