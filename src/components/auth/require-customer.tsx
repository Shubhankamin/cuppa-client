"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingList } from "@/components/feedback/loading-list";
import { useSession } from "@/hooks/use-session";
import { session } from "@/lib/auth";
import { loginPath } from "@/lib/auth/next-path";
import { WrongAccount } from "./wrong-account";

/**
 * Shows its children to signed-in customers only. This is for a good experience, not
 * security: the API checks every request itself.
 */
export function RequireCustomer({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { status, user, error } = useSession();

  useEffect(() => {
    if (status === "unchecked") void session.restore();
    if (status === "signed-out") {
      router.replace(loginPath(window.location.pathname + window.location.search));
    }
  }, [status, router]);

  if (status === "signed-in") return children;
  if (status === "wrong-role") return <WrongAccount user={user} />;
  if (status === "error") {
    return <ErrorState error={error} title="We couldn't check your login" onRetry={() => void session.restore()} />;
  }
  return <LoadingList label="Checking your login" />;
}
