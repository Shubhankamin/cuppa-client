import type { Metadata } from "next";
import { PaymentHistory } from "@/components/history/payment-history";

export const metadata: Metadata = { title: "Payments and refunds" };

export default function PaymentsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">Payments and refunds</h1>
      <PaymentHistory />
    </div>
  );
}
