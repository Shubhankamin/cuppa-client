"use client";

import { ErrorState } from "@/components/feedback/error-state";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center">
      <ErrorState error={error} onRetry={retry} title="Something went wrong" />
    </main>
  );
}
