import Link from "next/link";
import { businessRules as rules } from "@/config/business-rules";

const items = [
  ["One at a time", "You have one active membership. Buy the next one early and it starts when the current one ends."],
  [
    "Daily limits",
    `Up to ${rules.maxDrinksPerDay} drinks a day, and ${rules.maxDrinksPerCafePerDay} a day at the same café.`,
  ],
  ["Credits expire", "Unused credits end with their membership. They don't roll over."],
] as const;

/** The terms to know before buying. */
export function MembershipRules() {
  return (
    <dl className="grid gap-8 md:grid-cols-2">
      {items.map(([title, body]) => (
        <div key={title}>
          <dt className="font-semibold">{title}</dt>
          <dd className="mt-1 text-muted-foreground">{body}</dd>
        </div>
      ))}
      <div>
        <dt className="font-semibold">{rules.refundWindowDays}-day First Membership Guarantee</dt>
        <dd className="mt-1 text-muted-foreground">
          Not for you? Ask for a refund within {rules.refundWindowDays} days of paying for your first membership. Later
          memberships aren&apos;t refundable.{" "}
          <Link href="/refund-policy" className="text-foreground underline underline-offset-4">
            How refunds work
          </Link>
        </dd>
      </div>
    </dl>
  );
}
