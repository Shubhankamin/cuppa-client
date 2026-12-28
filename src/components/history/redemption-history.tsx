"use client";

import { Coffee } from "lucide-react";
import Link from "next/link";
import { Details, ExpandableRow } from "@/components/expandable-row";
import { EmptyState } from "@/components/feedback/empty-state";
import { PagedList } from "@/components/paged-list";
import { Button } from "@/components/ui/button";
import { customerApi } from "@/lib/customer-api";
import { formatDate, formatDateTime } from "@/lib/formatters/date";
import { plural } from "@/lib/plural";
import { queryKeys } from "@/lib/query/keys";

export function RedemptionHistory() {
  return (
    <PagedList
      label="Your coffees"
      queryKey={queryKeys.redemptions.list}
      load={customerApi.listRedemptions}
      empty={
        <EmptyState
          icon={Coffee}
          title="No coffees yet"
          description="Drinks you redeem will appear here."
          action={
            <Button asChild variant="outline">
              <Link href="/cafes">Find a café</Link>
            </Button>
          }
        />
      }
    >
      {(item) => (
        <ExpandableRow
          title={item.beverage.name}
          detail={`${item.cafe.name}, ${formatDate(item.redeemedAt)}`}
          aside={item.status === "REVERSED" ? "Returned" : plural(item.creditsUsed, "credit")}
        >
          <Details
            rows={[
              ["Café", <Link key="cafe" href={`/cafes/${item.cafe.slug}`} className="underline underline-offset-4">{item.cafe.name}</Link>],
              ["Branch", item.branch.name],
              ["Time", formatDateTime(item.redeemedAt)],
              ["Credits", String(item.creditsUsed)],
              ...(item.reversedAt ? [["Returned", formatDateTime(item.reversedAt)] as [string, string]] : []),
            ]}
          />
          <p className="mt-4 text-muted-foreground">
            {item.status === "REVERSED"
              ? "The café reversed this drink."
              : "Something wrong? Only the café can reverse a drink, so ask them the same day."}
          </p>
        </ExpandableRow>
      )}
    </PagedList>
  );
}
