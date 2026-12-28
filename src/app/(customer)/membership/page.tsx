import type { Metadata } from "next";
import { CurrentMembership } from "@/components/membership/current-membership";
import { CreditHistory, MembershipHistory } from "@/components/membership/membership-history";
import { MembershipRules } from "@/components/membership/membership-rules";

export const metadata: Metadata = { title: "Membership" };

export default function MembershipPage() {
  return (
    <div className="space-y-14">
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Membership</h1>
        <CurrentMembership />
      </div>
      <div className="grid gap-14 md:grid-cols-2 md:gap-10">
        <section aria-labelledby="credits">
          <h2 id="credits" className="mb-4 text-xl font-bold">
            Credit history
          </h2>
          <CreditHistory />
        </section>
        <section aria-labelledby="memberships">
          <h2 id="memberships" className="mb-4 text-xl font-bold">
            Your memberships
          </h2>
          <MembershipHistory />
        </section>
      </div>
      <section aria-labelledby="rules">
        <h2 id="rules" className="mb-6 text-xl font-bold">
          How it works
        </h2>
        <MembershipRules />
      </section>
    </div>
  );
}
