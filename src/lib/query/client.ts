import { QueryClient } from "@tanstack/react-query";
import { isApiError } from "@/lib/api/errors";

const MAX_RETRIES = 2;

/** Retry only what may succeed unchanged: no answer, or a server fault. Never a refusal or a rate limit. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES || !isApiError(error)) return false;
  return error.status === 0 || error.status >= 500;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: shouldRetry },
      // Repeating a write is the caller's decision (see Idempotency-Key for purchases).
      mutations: { retry: false },
    },
  });
}

let browserClient: QueryClient | undefined;

/** One client per server render, so customers never share data; one for the life of the page in the browser. */
export function getQueryClient(): QueryClient {
  if (typeof window === "undefined") return createQueryClient();
  browserClient ??= createQueryClient();
  return browserClient;
}
