"use client";

import { type QueryKey, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { type ReactNode, useId } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { ApiResponse } from "@/lib/api/client";
import { getErrorMessage } from "@/lib/api/errors";
import { customerApi } from "@/lib/customer-api";
import { formatDate, formatDateTime } from "@/lib/formatters/date";
import { formatPaise } from "@/lib/formatters/money";
import { paymentStatusLabels } from "@/lib/labels";
import { queryKeys } from "@/lib/query/keys";

const recent = { page: 1, limit: 3 };

export function RecentActivity() {
  return (
    <div className="grid gap-10 md:grid-cols-3 md:gap-8">
      <RecentList
        title="Recent coffees"
        href="/history"
        empty="Your coffees will appear here."
        queryKey={queryKeys.redemptions.list(recent)}
        load={(signal) => customerApi.listRedemptions(recent, signal)}
      >
        {(item) => (
          <Row
            title={item.beverage.name}
            detail={`${item.cafe.name}, ${formatDate(item.redeemedAt)}${item.status === "REVERSED" ? ". Returned" : ""}`}
          />
        )}
      </RecentList>
      <RecentList
        title="Updates"
        href="/notifications"
        empty="News about your membership will appear here."
        queryKey={queryKeys.notifications.list(recent)}
        load={(signal) => customerApi.listNotifications(recent, signal)}
      >
        {(item) => <Row title={item.title} detail={formatDateTime(item.createdAt)} />}
      </RecentList>
      <RecentList
        title="Payments"
        href="/payments"
        empty="Your payments will appear here."
        queryKey={queryKeys.payments.list(recent)}
        load={(signal) => customerApi.listPayments(recent, signal)}
      >
        {(item) => (
          <Row
            title={`${item.subscription.plan.name}, ${formatPaise(item.amountPaise)}`}
            detail={`${paymentStatusLabels[item.status]}, ${formatDate(item.createdAt)}`}
          />
        )}
      </RecentList>
    </div>
  );
}

function RecentList<T extends { id: string }>({
  title,
  href,
  empty,
  queryKey,
  load,
  children,
}: {
  title: string;
  href: string;
  empty: string;
  queryKey: QueryKey;
  load: (signal: AbortSignal) => Promise<ApiResponse<T[]>>;
  children: (item: T) => ReactNode;
}) {
  const id = useId();
  const list = useQuery({ queryKey, queryFn: ({ signal }) => load(signal) });
  return (
    <section aria-labelledby={id}>
      <div className="flex items-center justify-between border-b">
        <h2 id={id} className="font-semibold">
          {title}
        </h2>
        <Link href={href} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
          See all<span className="sr-only">: {title}</span>
        </Link>
      </div>
      {list.isPending ? (
        <div role="status" className="space-y-2 pt-4">
          <span className="sr-only">Loading</span>
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : list.isError ? (
        <div role="alert" className="pt-4 text-sm">
          <p>{getErrorMessage(list.error)}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void list.refetch()}>
            Try again
          </Button>
        </div>
      ) : list.data.data.length === 0 ? (
        <p className="pt-4 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="divide-y">
          {list.data.data.map((item) => (
            <li key={item.id}>{children(item)}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Row({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="py-3">
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}
