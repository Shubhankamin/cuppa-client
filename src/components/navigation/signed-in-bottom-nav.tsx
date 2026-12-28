"use client";

import { useSession } from "@/hooks/use-session";
import { CustomerBottomNav } from "./customer-bottom-nav";

/** Keeps the phone navigation on public pages, such as Explore, for signed-in customers. */
export function SignedInBottomNav() {
  if (useSession().status !== "signed-in") return null;
  return (
    <>
      {/* Room for the fixed navigation, in the footer's colour. */}
      <div aria-hidden className="h-[calc(4rem+env(safe-area-inset-bottom))] bg-espresso md:hidden" />
      <CustomerBottomNav />
    </>
  );
}
