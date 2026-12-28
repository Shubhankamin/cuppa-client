"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";

/** The public header's buttons: log in and join, or the way into the app. */
export function HeaderActions() {
  const { status } = useSession();
  if (status === "signed-in") {
    return (
      <Button asChild>
        <Link href="/home">My Cuppa</Link>
      </Button>
    );
  }
  // Hidden, not removed, while checking: the header keeps its shape and shows no wrong buttons.
  const checking = status === "loading" && "invisible";
  return (
    <>
      <Button asChild variant="ghost" className={cn("hidden md:inline-flex", checking)}>
        <Link href="/login">Log in</Link>
      </Button>
      <Button asChild className={cn(checking)}>
        <Link href="/register">Join Cuppa</Link>
      </Button>
    </>
  );
}
