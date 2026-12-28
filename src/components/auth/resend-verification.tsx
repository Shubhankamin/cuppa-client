"use client";

import { type ComponentProps, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCountdown } from "@/hooks/use-countdown";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { session } from "@/lib/auth";

/** The API sends at most one link a minute. */
const RESEND_AFTER_SECONDS = 60;

export function ResendVerification(props: ComponentProps<typeof Button>) {
  const [pending, setPending] = useState(false);
  const { secondsLeft, start } = useCountdown();

  async function resend() {
    setPending(true);
    try {
      const { data } = await session.request<{ sentTo: string }>("/auth/email/resend", { method: "POST" });
      start(RESEND_AFTER_SECONDS);
      toast.success("Link sent", { description: `Check ${data.sentTo}. It works for 24 hours.` });
    } catch (error) {
      if (isApiError(error, "TRY_AGAIN_LATER")) {
        const seconds = Number(error.errors[0]?.message);
        start(Number.isFinite(seconds) && seconds > 0 ? seconds : RESEND_AFTER_SECONDS);
        toast.info("We sent a link recently", { description: "Check your inbox and spam folder." });
      } else if (isApiError(error, "ALREADY_VERIFIED")) {
        await session.reloadUser().catch(() => {});
      } else {
        toast.error("We couldn't send the link", { description: getErrorMessage(error) });
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Button variant="outline" size="sm" {...props} disabled={pending || secondsLeft > 0} onClick={resend}>
      {secondsLeft > 0 ? `Send again in ${formatWait(secondsLeft)}` : "Send link again"}
    </Button>
  );
}

/** After five links in an hour the wait can be most of an hour. */
function formatWait(seconds: number): string {
  return seconds < 100 ? `${seconds}s` : `${Math.ceil(seconds / 60)} min`;
}
