import type { Metadata } from "next";
import { RedemptionHistory } from "@/components/history/redemption-history";

export const metadata: Metadata = { title: "Your coffees" };

export default function HistoryPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">Your coffees</h1>
      <RedemptionHistory />
    </div>
  );
}
