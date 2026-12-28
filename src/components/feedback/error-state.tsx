"use client";

import { Button } from "@/components/ui/button";
import { getErrorMessage, isApiError } from "@/lib/api/errors";

/** A failed load, with a way to try again. Unexpected errors show the request id for support. */
export function ErrorState({
  error,
  onRetry,
  title = "We couldn't load this",
}: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
}) {
  const requestId = isApiError(error) && error.isUnexpected ? error.requestId : undefined;
  return (
    <div role="alert" className="flex flex-col items-center px-5 py-14 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">{getErrorMessage(error)}</p>
      {requestId && (
        <p className="mt-2 text-xs break-all text-muted-foreground">
          Reference: <span className="font-mono select-all">{requestId}</span>
        </p>
      )}
      {onRetry && (
        <Button variant="outline" className="mt-6" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
