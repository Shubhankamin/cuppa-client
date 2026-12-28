"use client";

import { useCanRedeem } from "@/hooks/use-memberships";
import { BottomNav } from "./bottom-nav";

export function CustomerBottomNav() {
  return <BottomNav canRedeem={useCanRedeem()} />;
}
