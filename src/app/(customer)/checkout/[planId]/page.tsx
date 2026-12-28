import type { Metadata } from "next";
import { Suspense } from "react";
import { Checkout } from "@/components/checkout/checkout";
import { LoadingList } from "@/components/feedback/loading-list";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage({ params }: PageProps<"/checkout/[planId]">) {
  return (
    <Suspense fallback={<LoadingList label="Loading membership" />}>
      <PlanCheckout params={params} />
    </Suspense>
  );
}

async function PlanCheckout({ params }: Pick<PageProps<"/checkout/[planId]">, "params">) {
  return <Checkout planId={(await params).planId} />;
}
