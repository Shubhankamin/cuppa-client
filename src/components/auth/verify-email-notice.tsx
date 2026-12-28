"use client";

import { MailCheck } from "lucide-react";
import { useEffect } from "react";
import { useSession } from "@/hooks/use-session";
import { session } from "@/lib/auth";
import { ResendVerification } from "./resend-verification";

/** Shown until the customer confirms their email, which they must do before buying. */
export function VerifyEmailNotice() {
  const { status, user } = useSession();
  const unverified = status === "signed-in" && user.emailVerifiedAt === null;

  // The link is often opened in another app or device, so look again when they come back.
  useEffect(() => {
    if (!unverified) return;
    const check = () => {
      if (document.visibilityState === "visible") session.reloadUser().catch(() => {});
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [unverified]);

  if (!unverified) return null;
  return (
    <section
      aria-label="Confirm your email"
      className="mb-8 flex flex-col gap-4 rounded-lg border bg-card p-4 sm:flex-row sm:items-center"
    >
      <MailCheck aria-hidden className="hidden size-6 shrink-0 text-caramel sm:block" />
      <div className="flex-1 text-sm">
        <p className="font-semibold">Confirm your email</p>
        <p className="mt-1 break-words text-muted-foreground">
          Open the link we sent to {user.email}. You need this before you can buy a membership.
        </p>
      </div>
      <ResendVerification className="self-start sm:self-center" />
    </section>
  );
}
