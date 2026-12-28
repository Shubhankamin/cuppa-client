"use client";

import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useMemberships } from "@/hooks/use-memberships";
import { MembershipCard, NoMembership, QueuedMembership } from "./membership-card";

export function CurrentMembership() {
  const memberships = useMemberships();
  if (memberships.isPending) {
    return (
      <div role="status">
        <span className="sr-only">Loading your membership</span>
        <Skeleton className="h-64" />
      </div>
    );
  }
  if (memberships.isError) {
    return (
      <ErrorState
        error={memberships.error}
        title="We couldn't load your membership"
        onRetry={() => void memberships.refetch()}
      />
    );
  }
  const { active, scheduled } = memberships.data;
  return (
    <div className="space-y-4">
      {active ? <MembershipCard membership={active} /> : !scheduled && <NoMembership />}
      {scheduled && <QueuedMembership membership={scheduled} />}
    </div>
  );
}
