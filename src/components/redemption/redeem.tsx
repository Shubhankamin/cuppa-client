"use client";

import { CircleCheck, Loader2, QrCode } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from "react";
import { ErrorState } from "@/components/feedback/error-state";
import { NoMembership } from "@/components/membership/membership-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMemberships } from "@/hooks/use-memberships";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { formatDate, formatDateTime } from "@/lib/formatters/date";
import { plural } from "@/lib/plural";
import type { RedemptionToken } from "@/types/api";
import { type RedemptionState, useRedemption } from "./use-redemption";

const QRCodeSVG = dynamic(() => import("qrcode.react").then((module) => module.QRCodeSVG), {
  ssr: false,
  loading: () => <Skeleton className="aspect-square w-full" />,
});

export function Redeem() {
  const { state, unreachable, issue, timeUp, cancel } = useRedemption();
  return (
    <div className="mx-auto max-w-sm">
      {state.step === "showing" ? (
        <Code code={state.code} endsAt={state.endsAt} unreachable={unreachable} onTimeUp={timeUp} onCancel={cancel} />
      ) : state.step === "checking" ? (
        <Message title="Checking your code">
          <p>
            {unreachable
              ? "We can't reach Cuppa to see if your code was used. Check your connection: we'll keep trying."
              : "Seeing whether it was scanned in time."}
          </p>
          <Loader2 aria-hidden className="mx-auto mt-6 size-8 animate-spin text-caramel" />
        </Message>
      ) : state.step === "used" ? (
        <Used redemption={state.redemption} />
      ) : (
        <Ready state={state} onIssue={issue} />
      )}
    </div>
  );
}

/** Everything around asking for a code: the first one, a new one, or why there is none. */
function Ready({
  state,
  onIssue,
}: {
  state: Extract<RedemptionState, { step: "idle" | "issuing" | "expired" | "replaced" | "refused" }>;
  onIssue: () => void;
}) {
  const memberships = useMemberships();
  if (memberships.isPending) {
    return (
      <div role="status">
        <span className="sr-only">Loading your membership</span>
        <Skeleton className="h-72" />
      </div>
    );
  }
  if (memberships.isError) {
    return <ErrorState error={memberships.error} onRetry={() => void memberships.refetch()} />;
  }

  const { active } = memberships.data;
  if (!active || (state.step === "refused" && isApiError(state.error, "MEMBERSHIP_INACTIVE"))) {
    return (
      <>
        <h1 className="mb-6 text-3xl font-bold tracking-tight">Redeem a drink</h1>
        <NoMembership />
      </>
    );
  }
  if (active.credit?.remainingCredits === 0 || (state.step === "refused" && isApiError(state.error, "INSUFFICIENT_CREDITS"))) {
    return (
      <Message title="You've used all your credits">
        <p>Buy your next membership now. It starts when this one ends{active.endsAt && `, on ${formatDate(active.endsAt)}`}.</p>
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href="/plans">See memberships</Link>
        </Button>
      </Message>
    );
  }
  if (state.step === "refused" && isApiError(state.error, "DAILY_LIMIT_REACHED")) {
    return (
      <Message title="That's all for today">
        <p>{getErrorMessage(state.error)}</p>
        <Button asChild size="lg" variant="outline" className="mt-6 w-full">
          <Link href="/history">See your coffees</Link>
        </Button>
      </Message>
    );
  }

  const { title, body, action } = copy(state);
  return (
    <Message title={title}>
      <p>{body}</p>
      <Button size="lg" className="mt-6 w-full" disabled={state.step === "issuing"} onClick={onIssue}>
        {state.step === "issuing" ? <Loader2 aria-hidden className="animate-spin" /> : <QrCode aria-hidden />}
        {action}
      </Button>
      {active.credit && (
        <p className="mt-4 text-sm">
          {active.plan.name}: {active.credit.remainingCredits} of {active.credit.totalCredits} credits left
          {active.endsAt && `, until ${formatDate(active.endsAt)}`}
        </p>
      )}
    </Message>
  );
}

function copy(state: RedemptionState): { title: string; body: string; action: string } {
  switch (state.step) {
    case "expired":
      return {
        title: "Your code ran out",
        body: "It wasn't used, and no credits were taken.",
        action: "Get a new code",
      };
    case "replaced":
      return {
        title: "This code was replaced",
        body: "A newer code was opened in another tab or on another device, or this one was cancelled. No credits were taken for it.",
        action: "Use this screen instead",
      };
    case "refused":
      return { title: "We couldn't get a code", body: getErrorMessage(state.error), action: "Try again" };
    default:
      return {
        title: "Redeem a drink",
        body: "Get your code when you reach the counter. It works once, for a short time.",
        action: "Show my code",
      };
  }
}

function Code({
  code,
  endsAt,
  unreachable,
  onTimeUp,
  onCancel,
}: {
  code: RedemptionToken;
  endsAt: number;
  unreachable: boolean;
  onTimeUp: () => void;
  onCancel: () => void;
}) {
  const secondsLeft = useSecondsUntil(endsAt, code.ttlSeconds, onTimeUp);
  return (
    <section aria-labelledby="code" className="text-center">
      <h1 id="code" className="text-3xl font-bold tracking-tight">
        Show this to the barista
      </h1>
      <p className="mt-2 text-muted-foreground">Tell them which drink you&apos;d like. They&apos;ll scan the code.</p>
      {/* White to the edge, so scanners find the code in any light. */}
      <div className="mt-6 rounded-lg border bg-white p-6">
        <QRCodeSVG value={code.token} level="M" marginSize={0} title="Your QR code" className="h-auto w-full" />
      </div>
      <p role="timer" className="mt-5 text-lg font-semibold tabular-nums">
        {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
        <span className="sr-only"> left</span>
      </p>
      <p aria-live="polite" className="mt-1 min-h-10 text-sm text-muted-foreground">
        {unreachable
          ? "We can't reach Cuppa right now. Your code can still be scanned."
          : `${plural(code.remainingCredits, "credit")} left. ${code.redemptionsToday} of ${code.maxPerDay} drinks used today.`}
      </p>
      <Button variant="ghost" className="mt-2" onClick={onCancel}>
        Cancel this code
      </Button>
    </section>
  );
}

/** Display only: the API decides when a code is over. */
function useSecondsUntil(endsAt: number, initial: number, onDone: () => void): number {
  const [secondsLeft, setSecondsLeft] = useState(initial);
  const done = useEffectEvent(onDone);
  useEffect(() => {
    const tick = () => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left > 0) return;
      clearInterval(timer);
      done();
    };
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [endsAt]);
  return secondsLeft;
}

function Used({ redemption }: { redemption: Extract<RedemptionState, { step: "used" }>["redemption"] }) {
  const { data, isFetching } = useMemberships();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const credit = data?.active?.credit;
  return (
    <section className="text-center">
      <CircleCheck aria-hidden className="mx-auto mb-5 size-14 text-success" strokeWidth={1.5} />
      <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold tracking-tight outline-none">
        Enjoy your {redemption.beverage.name}
      </h1>
      <p className="mt-3 text-muted-foreground">
        {redemption.cafe.name}, {redemption.branch.name}
        <br />
        {formatDateTime(redemption.redeemedAt)}
      </p>
      <p className="mt-5 min-h-6 font-medium">
        {plural(redemption.creditsUsed, "credit")} used
        {/* The old balance is hidden until the API has sent the new one. */}
        {credit && !isFetching && `, ${credit.remainingCredits} left`}
      </p>
      <Button asChild size="lg" className="mt-8 w-full">
        <Link href="/home">Done</Link>
      </Button>
      <p className="mt-4 text-sm text-muted-foreground">Wrong drink? Ask the barista to reverse it now.</p>
    </section>
  );
}

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section role="status" className="pt-6 text-center text-muted-foreground">
      <h1 className="mb-3 text-3xl font-bold tracking-tight text-foreground">{title}</h1>
      {children}
    </section>
  );
}
