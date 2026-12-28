import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingList } from "@/components/feedback/loading-list";
import { RefundRequest } from "@/components/refund/refund-request";

export const metadata: Metadata = { title: "Ask for a refund" };

export default function RefundPage({ params }: PageProps<"/membership/[id]/refund">) {
  return (
    <div className="max-w-lg">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">Ask for a refund</h1>
      <Suspense fallback={<LoadingList label="Checking your refund" />}>
        <Request params={params} />
      </Suspense>
    </div>
  );
}

async function Request({ params }: Pick<PageProps<"/membership/[id]/refund">, "params">) {
  return <RefundRequest membershipId={(await params).id} />;
}
