import type { Metadata } from "next";
import { Redeem } from "@/components/redemption/redeem";

export const metadata: Metadata = { title: "Redeem" };

export default function RedeemPage() {
  return <Redeem />;
}
