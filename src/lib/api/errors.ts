import type { ErrorEnvelope } from "@/types/api";

/** Problems found by the client itself, as opposed to codes sent by the API. */
export type ClientErrorCode = "NETWORK_ERROR" | "TIMEOUT" | "INVALID_RESPONSE";

/** Any failed API call. Branch on `code`, never on `message`. */
export class ApiError extends Error {
  readonly code: string;
  /** HTTP status, or 0 when no response arrived. */
  readonly status: number;
  readonly errors: ErrorEnvelope["errors"];
  readonly requestId: string | undefined;

  constructor(options: {
    code: string;
    message: string;
    status?: number;
    errors?: ErrorEnvelope["errors"];
    requestId?: string;
    cause?: unknown;
  }) {
    super(options.message, { cause: options.cause });
    this.name = "ApiError";
    this.code = options.code;
    this.status = options.status ?? 0;
    this.errors = options.errors ?? [];
    this.requestId = options.requestId;
  }

  /** The first message for each field, ready to show next to form inputs. */
  get fieldErrors(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const { field, message } of this.errors) {
      if (field && !(field in result)) result[field] = message;
    }
    return result;
  }

  /** The failure is not something the customer did, so support may need the request id. */
  get isUnexpected(): boolean {
    return this.status >= 500 || this.code === "INVALID_RESPONSE";
  }
}

export function isApiError(error: unknown, code?: string): error is ApiError {
  return error instanceof ApiError && (code === undefined || error.code === code);
}

const CLIENT_COPY: Record<string, string> = {
  NETWORK_ERROR: "We couldn't reach Cuppa. Check your connection and try again.",
  TIMEOUT: "This is taking longer than usual. Please try again.",
  RATE_LIMITED: "Too many requests from this network. Wait a few minutes and try again.",
  SERVICE_UNAVAILABLE: "Cuppa is temporarily unavailable. Please try again in a few minutes.",
};

/** What to tell the customer. The API writes its 4xx messages for people; 5xx ones stay generic. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const copy = CLIENT_COPY[error.code];
    if (copy) return copy;
    if (!error.isUnexpected) return error.message;
  }
  return "Something went wrong on our side. Please try again.";
}
