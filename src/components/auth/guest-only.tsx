"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { useSession } from "@/hooks/use-session";
import { safeNextPath } from "@/lib/auth/next-path";
import { WrongAccount } from "./wrong-account";

/** For login and registration: moves on to `?next=` once signed in, in this tab or another. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { status, user } = useSession();

  useEffect(() => {
    if (status === "signed-in") {
      router.replace(safeNextPath(new URLSearchParams(window.location.search).get("next")));
    }
  }, [status, router]);

  return status === "wrong-role" ? <WrongAccount user={user} /> : children;
}
