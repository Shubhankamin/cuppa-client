"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";

/** For a server-rendered part whose data could not be loaded. */
export function ReloadError({ what }: { what: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div role="alert" className="rounded-lg border bg-card px-5 py-10 text-center">
      <p className="font-semibold">We couldn&apos;t load {what}</p>
      <p className="mt-1 text-sm text-muted-foreground">Please try again in a moment.</p>
      <Button
        variant="outline"
        className="mt-5"
        disabled={pending}
        onClick={() => startTransition(() => router.refresh())}
      >
        Try again
      </Button>
    </div>
  );
}
