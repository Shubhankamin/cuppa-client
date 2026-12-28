import type { Metadata } from "next";
import { Container, PageHeading } from "@/components/marketing/section";
import { businessRules } from "@/config/business-rules";

const days = businessRules.refundWindowDays;

export const metadata: Metadata = {
  title: "Refund policy",
  description: `The ${days}-day First Membership Guarantee: who can ask for a refund, how much, and how.`,
  alternates: { canonical: "/refund-policy" },
};

// Follows cuppa-backend/docs/business-rules.md, "Refunds".
export default function RefundPolicyPage() {
  return (
    <Container className="pb-20">
      <PageHeading title="Refund policy">
        Your first membership comes with a {days}-day guarantee. Later memberships aren&apos;t refundable.
      </PageHeading>
      <div className="max-w-2xl space-y-10 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:mt-2 [&_ul]:list-disc [&_ul]:pl-5">
        <section>
          <h2>What you get back</h2>
          <ul>
            <li>If you haven&apos;t used any credits, the full price.</li>
            <li>If you&apos;ve used some, the share of the price for the credits you haven&apos;t used.</li>
            <li>Credits you&apos;ve used aren&apos;t refundable.</li>
          </ul>
        </section>
        <section>
          <h2>When you can ask</h2>
          <p>
            Within {days} days of paying. The date is fixed when you pay, and you can see it with your membership. A first
            membership that is still waiting to start can be refunded in full.
          </p>
        </section>
        <section>
          <h2>How it works</h2>
          <ul>
            <li>Ask from your membership page. You&apos;ll see the current amount before you send the request.</li>
            <li>
              We review every request. You can keep using your credits meanwhile, so the amount is worked out again when
              it&apos;s approved.
            </li>
            <li>Once approved, your membership ends and its remaining credits are removed.</li>
            <li>The money goes back to the payment method you used.</li>
          </ul>
        </section>
        <section>
          <h2>The terms you agreed to</h2>
          <p>
            You see the refund terms for your purchase before you pay, and they stay with that membership. If this policy
            changes later, memberships you already bought keep their terms.
          </p>
        </section>
      </div>
    </Container>
  );
}
