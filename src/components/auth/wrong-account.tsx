import { EmptyState } from "@/components/feedback/empty-state";
import type { User } from "@/types/api";
import { SignOutButton } from "./sign-out-button";

/** Someone signed in with a café or admin account. Cuppa's web apps share one sign-in per browser. */
export function WrongAccount({ user }: { user: User }) {
  return (
    <EmptyState
      title="This isn't a customer account"
      description={`This browser is logged in as ${user.email}, which belongs to another Cuppa dashboard. Logging out here logs you out of that dashboard too.`}
      action={<SignOutButton>Log out and use another account</SignOutButton>}
    />
  );
}
