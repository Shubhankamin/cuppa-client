import { QrCode } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/formatters/date";
import type { Membership } from "@/types/api";

/** The membership in use. Every number is the API's; nothing is worked out here. */
export function MembershipCard({ membership }: { membership: Membership }) {
  const { credit, endsAt, plan } = membership;
  const remaining = credit?.remainingCredits ?? 0;
  return (
    <section aria-label="Your membership" className="rounded-lg bg-espresso p-6 text-cream sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <p className="font-semibold">{plan.name}</p>
        {endsAt && <p className="text-sm text-cream/80">Ends {formatDate(endsAt)}</p>}
      </div>
      <p className="mt-8 flex items-baseline gap-3">
        <span className="font-heading text-7xl leading-none font-extrabold tracking-tight">{remaining}</span>
        <span className="text-cream/80">
          {credit && `of ${credit.totalCredits} `}credits left
        </span>
      </p>
      {remaining > 0 ? (
        <Button asChild size="lg" className="mt-8 w-full bg-cream text-espresso hover:bg-cream/90 sm:w-auto">
          <Link href="/redeem">
            <QrCode aria-hidden /> Redeem a drink
          </Link>
        </Button>
      ) : (
        <p className="mt-8 text-cream/80">You&apos;ve used all your credits on this membership.</p>
      )}
    </section>
  );
}

export function QueuedMembership({ membership }: { membership: Membership }) {
  return (
    <section aria-label="Your next membership" className="rounded-lg border bg-card p-5">
      <p className="font-semibold">Next: {membership.plan.name}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {membership.creditsGranted} credits
        {membership.startsAt && `, starting on ${formatDate(membership.startsAt)}`}
        {membership.endsAt && ` until ${formatDate(membership.endsAt)}`}
      </p>
    </section>
  );
}

export function NoMembership() {
  return (
    <section aria-label="Your membership" className="rounded-lg bg-espresso p-6 text-cream sm:p-8">
      <h2 className="text-2xl font-bold tracking-tight">Start with a membership</h2>
      <p className="mt-2 max-w-md text-cream/80">Choose a plan, get your credits and use them at any café on Cuppa.</p>
      <Button asChild size="lg" className="mt-6 bg-cream text-espresso hover:bg-cream/90">
        <Link href="/plans">See memberships</Link>
      </Button>
    </section>
  );
}
