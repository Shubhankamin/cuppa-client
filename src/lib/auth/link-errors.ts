import { isApiError } from "@/lib/api/errors";

/** The emailed link cannot be used: unknown, already used, replaced, expired or mistyped. */
export function isBadLinkError(error: unknown): boolean {
  return (
    isApiError(error, "INVALID_LINK") ||
    isApiError(error, "LINK_EXPIRED") ||
    (isApiError(error, "VALIDATION_ERROR") && "token" in error.fieldErrors)
  );
}
