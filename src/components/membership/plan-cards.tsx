import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { ReloadError } from "@/components/feedback/reload-error";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { loadPlans } from "@/lib/catalogue";
import { formatPaise } from "@/lib/formatters/money";
import { plural } from "@/lib/plural";

/** Plans on sale. Every card has the same rows, so they can be compared across. */
export async function PlanCards() {
  const plans = await loadPlans();
  if (!plans.ok) return <ReloadError what="memberships" />;
  if (plans.data.length === 0) {
    return <EmptyState title="No memberships on sale right now" description="Please check back soon." />;
  }
  return (
    <ul className="grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]">
      {plans.data.map((plan) => (
        <li key={plan.id} className="flex flex-col rounded-lg border bg-card p-6">
          <h3 className="text-xl font-semibold">{plan.name}</h3>
          <p className="mt-1 min-h-10 text-sm text-muted-foreground">{plan.description}</p>
          <p className="mt-6 font-heading text-4xl font-extrabold tracking-tight">{formatPaise(plan.pricePaise)}</p>
          <dl className="mt-6 divide-y border-y text-sm">
            <div className="flex justify-between py-3">
              <dt className="text-muted-foreground">Credits</dt>
              <dd className="font-semibold">{plan.credits}</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-muted-foreground">Valid for</dt>
              <dd className="font-semibold">{plural(plan.durationDays, "day")}</dd>
            </div>
          </dl>
          <Button asChild className="mt-6 w-full">
            <Link href={`/checkout/${plan.id}`}>Choose {plan.name}</Link>
          </Button>
        </li>
      ))}
    </ul>
  );
}

export function PlanCardsSkeleton() {
  return (
    <div role="status" className="grid gap-4 md:grid-cols-3">
      <span className="sr-only">Loading memberships</span>
      <Skeleton className="h-80" />
      <Skeleton className="h-80" />
      <Skeleton className="h-80" />
    </div>
  );
}
