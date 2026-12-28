import type { ErrorEnvelope, PageMeta, SuccessEnvelope } from "@/types/api";
import { ApiError } from "./errors";

type Query = Record<string, string | number | boolean | null | undefined>;

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Empty, null and undefined values are left out. */
  query?: Query;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Lets the request finish, and its cookies be stored, even if the page closes meanwhile. */
  keepalive?: boolean;
}

export interface ApiResponse<T> {
  data: T;
  meta: PageMeta | undefined;
  /** Some endpoints say more with the status, e.g. 202 while a payment is pending. */
  status: number;
}

export interface ApiClientOptions {
  baseUrl: string;
  timeoutMs?: number;
}

export type ApiClient = ReturnType<typeof createApiClient>;

/**
 * The one way this app talks to the Cuppa API: builds the URL, applies a timeout,
 * unwraps the response envelope, and turns every failure into an ApiError. A
 * request cancelled through `signal` rejects with the browser's own abort reason.
 */
export function createApiClient({ baseUrl, timeoutMs: defaultTimeoutMs = 15_000 }: ApiClientOptions) {
  async function request<T>(path: `/${string}`, options: RequestOptions = {}): Promise<ApiResponse<T>> {
    const { method = "GET", query, body, headers, signal, timeoutMs = defaultTimeoutMs, keepalive } = options;
    const timeout = AbortSignal.timeout(timeoutMs);

    let status: number;
    let text: string;
    let requestId: string | undefined;
    try {
      const response = await fetch(buildUrl(baseUrl, path, query), {
        method,
        headers: {
          Accept: "application/json",
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        // The refresh cookie exists only on /auth, so no other call needs credentials.
        credentials: path.startsWith("/auth/") ? "include" : "omit",
        keepalive,
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      status = response.status;
      requestId = response.headers.get("X-Request-Id") ?? undefined;
      text = await response.text();
    } catch (cause) {
      if (signal?.aborted) throw signal.reason;
      if (timeout.aborted) throw new ApiError({ code: "TIMEOUT", message: "The request timed out", cause });
      throw new ApiError({ code: "NETWORK_ERROR", message: "The API could not be reached", cause });
    }

    const envelope = parseEnvelope<T>(text);
    if (status >= 200 && status < 300 && envelope?.success === true) {
      return { data: envelope.data, meta: envelope.meta, status };
    }
    if (envelope?.success === false) {
      throw new ApiError({ ...envelope, status, requestId: envelope.requestId ?? requestId });
    }
    // For example an HTML error page from a proxy in front of the API.
    throw new ApiError({ code: "INVALID_RESPONSE", message: `Unexpected response (${status})`, status, requestId });
  }

  return { request };
}

function buildUrl(baseUrl: string, path: string, query: Query = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const search = params.toString();
  return `${baseUrl}${path}${search ? `?${search}` : ""}`;
}

function parseEnvelope<T>(text: string): SuccessEnvelope<T> | ErrorEnvelope | null {
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== "object" || value === null || !("success" in value)) return null;
    if (value.success === true && "data" in value) return value as SuccessEnvelope<T>;
    if (value.success === false && "code" in value) return value as ErrorEnvelope;
    return null;
  } catch {
    return null;
  }
}
