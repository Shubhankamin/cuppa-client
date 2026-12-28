"use client";

import { type ComponentProps, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/errors";
import { session } from "@/lib/auth";

/** `everywhere` ends the session on every device. */
export function SignOutButton({
  everywhere = false,
  children = "Log out",
  ...props
}: ComponentProps<typeof Button> & { everywhere?: boolean }) {
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    try {
      await (everywhere ? session.logoutAll() : session.logout());
      // A full page load, so nothing the customer saw stays in memory on a shared device.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch (error) {
      toast.error("You're still logged in", { description: getErrorMessage(error) });
      setPending(false);
    }
  }

  return (
    <Button type="button" variant="outline" disabled={pending} aria-busy={pending} onClick={signOut} {...props}>
      {children}
    </Button>
  );
}
