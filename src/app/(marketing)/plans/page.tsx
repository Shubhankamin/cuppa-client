import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, PageHeading } from "@/components/marketing/section";
import { MembershipRules } from "@/components/membership/membership-rules";
import { PlanCards, PlanCardsSkeleton } from "@/components/membership/plan-cards";

export const metadata: Metadata = {
  title: "Membership plans",
  description: "Compare Cuppa memberships: price, credits and how long they last. First memberships can be refunded.",
  alternates: { canonical: "/plans" },
};

export default function PlansPage() {
  return (
    <Container className="pb-20">
      <PageHeading title="Choose your membership">
        Every plan works at every café on Cuppa. The difference is how many credits you get, and for how long.
      </PageHeading>
      <h2 className="sr-only">Plans</h2>
      <Suspense fallback={<PlanCardsSkeleton />}>
        <PlanCards />
      </Suspense>
      <section aria-labelledby="terms" className="mt-20 border-t pt-12">
        <h2 id="terms" className="mb-8 text-2xl font-bold tracking-tight">
          Good to know before you buy
        </h2>
        <MembershipRules />
      </section>
    </Container>
  );
}
