"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AuthHeading } from "@/components/auth/auth-heading";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingList } from "@/components/feedback/loading-list";
import { Button } from "@/components/ui/button";
import { useLinkToken } from "@/hooks/use-link-token";
import { useSession } from "@/hooks/use-session";
import { publicApi } from "@/lib/api";
import { session } from "@/lib/auth";
import { isBadLinkError } from "@/lib/auth/link-errors";
import { ResendVerification } from "./resend-verification";

type Result = { status: "verifying" | "verified" | "bad-link" } | { status: "failed"; error: unknown };

/** Confirms the email straight away. Works signed out: the link may open on another device. */
export function VerifyEmail() {
  const token = useLinkToken();
  const { status: sessionStatus, user } = useSession();
  const [result, setResult] = useState<Result>({ status: "verifying" });
  const started = useRef(false);

  async function verify(value: string) {
    setResult({ status: "verifying" });
    try {
      await publicApi.request("/auth/email/verify", { method: "POST", body: { token: value } });
      setResult({ status: "verified" });
    } catch (error) {
      setResult(isBadLinkError(error) ? { status: "bad-link" } : { status: "failed", error });
    }
  }

  // A link works once, so never send it twice (React runs effects twice in development).
  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    void verify(token);
  }, [token]);

  const signedIn = sessionStatus === "signed-in";
  const verified = result.status === "verified";
  // The session may still be loading when the link is confirmed.
  useEffect(() => {
    if (verified && signedIn) session.reloadUser().catch(() => {});
  }, [verified, signedIn]);

  if (verified) {
    return (
      <div role="status">
        <AuthHeading title="Email confirmed">You&apos;re all set to choose a membership.</AuthHeading>
        <div className="flex flex-col gap-3">
          <Button asChild size="lg">
            <Link href="/plans">See memberships</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href={signedIn ? "/home" : "/login"}>{signedIn ? "Go to home" : "Log in"}</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (result.status === "failed" && token) {
    return (
      <ErrorState error={result.error} title="We couldn't confirm your email" onRetry={() => void verify(token)} />
    );
  }

  if (token === null || result.status === "bad-link") {
    if (signedIn && user.emailVerifiedAt) {
      return (
        <div role="status">
          <AuthHeading title="Your email is already confirmed" />
          <Button asChild size="lg" className="w-full">
            <Link href="/home">Go to home</Link>
          </Button>
        </div>
      );
    }
    return (
      <div role="alert">
        <AuthHeading title="This link doesn't work">
          It may have expired, been used already, or been replaced by a newer one.
          {!signedIn && " Log in and we can send you another."}
        </AuthHeading>
        {signedIn ? (
          <ResendVerification size="lg" className="w-full" />
        ) : (
          <Button asChild size="lg" className="w-full">
            <Link href="/login">Log in</Link>
          </Button>
        )}
      </div>
    );
  }

  return <LoadingList rows={2} label="Confirming your email" />;
}
