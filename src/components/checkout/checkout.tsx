"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ErrorState } from "@/components/feedback/error-state";
import { EmptyState } from "@/components/feedback/empty-state";
import { LoadingList } from "@/components/feedback/loading-list";
import { FormError } from "@/components/forms/form-error";
import { SubmitButton } from "@/components/forms/submit-button";
import { MembershipRules } from "@/components/membership/membership-rules";
import { Button } from "@/components/ui/button";
import { useMemberships } from "@/hooks/use-memberships";
import { useSession } from "@/hooks/use-session";
import { catalogue } from "@/lib/api";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { formatDate } from "@/lib/formatters/date";
import { queryKeys } from "@/lib/query/keys";
import { MockCheckoutDialog } from "./mock-checkout-dialog";
import { OrderSummary } from "./order-summary";
import { PendingPayment } from "./pending-payment";
import { PurchaseComplete } from "./purchase-complete";
import { ReviewStep } from "./review-step";
import { OrderExpiredError, usePurchase } from "./use-purchase";

export function Checkout({ planId }: { planId: string }) {
  const { user } = useSession();
  if (!user) return null;
  return <CheckoutSteps key={planId} userId={user.id} planId={planId} />;
}

function checkoutErrorMessage(error: unknown): string | undefined {
  if (!error) return undefined;
  if (error instanceof OrderExpiredError) return "That order has expired and you weren't charged for it. Please start again.";
  if (isApiError(error, "EMAIL_NOT_VERIFIED")) return "Confirm your email first. Use the link we sent you, then come back.";
  return getErrorMessage(error);
}

function CheckoutSteps({ userId, planId }: { userId: string; planId: string }) {
  const { state, busy, error, start, pay, checkPayment, settle } = usePurchase(userId, planId);
  const message = checkoutErrorMessage(error);

  switch (state.step) {
    case "plan":
      return <PlanStep planId={planId} busy={busy} error={message} onContinue={start} />;
    case "review":
      return (
        <>
          <ReviewStep
            purchase={state.purchase}
            paymentFailed={state.paymentFailed}
            busy={busy}
            error={message}
            onPay={() => pay(state.purchase)}
          />
          {state.purchase.checkout.provider === "MOCK" && <MockCheckoutDialog />}
        </>
      );
    case "unconfirmed":
      return (
        <section className="max-w-md">
          <h1 className="text-3xl font-bold tracking-tight">We need to check your payment</h1>
          <p className="mt-4 text-muted-foreground">
            You tried to pay, but we haven&apos;t been able to confirm it yet. Please don&apos;t pay again.
          </p>
          <div className="mt-6 space-y-4">
            <FormError message={message} />
            <SubmitButton type="button" pending={busy} onClick={checkPayment}>
              Check payment
            </SubmitButton>
            <Button asChild variant="outline" size="lg" className="w-full">
              <Link href="/payments">See your payments</Link>
            </Button>
          </div>
        </section>
      );
    case "pending":
      return <PendingPayment paymentId={state.paymentId} onSettled={settle} />;
    case "complete":
      return <PurchaseComplete purchase={state.purchase} />;
  }
}

function PlanStep({
  planId,
  busy,
  error,
  onContinue,
}: {
  planId: string;
  busy: boolean;
  error: string | undefined;
  onContinue: () => void;
}) {
  const { user } = useSession();
  const plans = useQuery({
    queryKey: queryKeys.plans,
    queryFn: async () => (await catalogue.listPlans()).data,
    staleTime: 60_000,
  });
  const memberships = useMemberships();

  const failed = plans.error ?? memberships.error;
  if (failed) {
    const retry = () => void Promise.all([plans.refetch(), memberships.refetch()]);
    return <ErrorState error={failed} title="We couldn't load this membership" onRetry={retry} />;
  }
  if (!plans.data || !memberships.data) return <LoadingList label="Loading membership" />;

  const plan = plans.data.find((item) => item.id === planId);
  if (!plan) {
    return (
      <EmptyState
        title="This membership isn't on sale"
        description="It may have changed since you opened the page."
        action={
          <Button asChild>
            <Link href="/plans">See memberships</Link>
          </Button>
        }
      />
    );
  }

  const { active, scheduled } = memberships.data;
  if (scheduled) {
    return (
      <EmptyState
        title="You already have a membership waiting"
        description={`Your ${scheduled.plan.name} membership starts${scheduled.startsAt ? ` on ${formatDate(scheduled.startsAt)}` : " next"}. You can buy another once it does.`}
        action={
          <Button asChild>
            <Link href="/membership">See your membership</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid gap-10 md:grid-cols-[2fr_3fr] md:gap-14">
      <div>
        <h1 className="mb-6 text-3xl font-bold tracking-tight">{plan.name} membership</h1>
        <OrderSummary amountPaise={plan.pricePaise} credits={plan.credits} durationDays={plan.durationDays} />
        <p className="mt-5 text-sm">
          {active?.endsAt
            ? `Your ${active.plan.name} membership runs until ${formatDate(active.endsAt)}. This one starts when it ends.`
            : "Starts as soon as your payment is confirmed."}
        </p>
        <div className="mt-6 space-y-4">
          <FormError message={error} />
          <SubmitButton type="button" pending={busy} disabled={busy || !user?.emailVerifiedAt} onClick={onContinue}>
            Continue
          </SubmitButton>
          <p className="text-sm text-muted-foreground">
            {user?.emailVerifiedAt
              ? "You'll see the refund terms before you pay."
              : "Confirm your email to continue. We send membership updates there."}
          </p>
        </div>
      </div>
      <section aria-labelledby="rules" className="border-t pt-8 md:border-t-0 md:border-l md:pt-0 md:pl-14">
        <h2 id="rules" className="mb-6 text-lg font-semibold">
          Good to know
        </h2>
        <MembershipRules />
      </section>
    </div>
  );
}
