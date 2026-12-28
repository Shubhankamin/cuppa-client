import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApiClient } from "@/lib/api/client";
import { ApiError, getErrorMessage } from "@/lib/api/errors";

const api = createApiClient({ baseUrl: "http://api.test/api/v1" });
const fetchMock = vi.fn<typeof fetch>();

function json(body: unknown, status = 200, headers?: HeadersInit) {
  return new Response(JSON.stringify(body), { status, headers });
}

async function failure(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}

/** A request that never answers, but honours its abort signal as the browser does. */
const hang: typeof fetch = (_url, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
  });

beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("requests", () => {
  it("unwraps data, meta and status", async () => {
    const meta = { page: 1, limit: 20, total: 1, totalPages: 1 };
    fetchMock.mockResolvedValue(json({ success: true, message: "ok", data: [1], meta }, 202));
    await expect(api.request("/things")).resolves.toEqual({ data: [1], meta, status: 202 });
  });

  it("encodes the query and leaves out empty values", async () => {
    fetchMock.mockResolvedValue(json({ success: true, message: "ok", data: null }));
    await api.request("/merchants/cafes", { query: { search: "a & b", locality: "", page: 2, x: undefined } });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("http://api.test/api/v1/merchants/cafes?search=a+%26+b&page=2");
  });

  it("sends a JSON body with its content type, and custom headers", async () => {
    fetchMock.mockResolvedValue(json({ success: true, message: "ok", data: null }));
    await api.request("/x", { method: "POST", body: { a: 1 }, headers: { "Idempotency-Key": "key-12345" } });
    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.body).toBe('{"a":1}');
    expect(init?.headers).toMatchObject({ "Content-Type": "application/json", "Idempotency-Key": "key-12345" });
  });

  it("sends cookies to /auth only", async () => {
    fetchMock.mockImplementation(async () => json({ success: true, message: "ok", data: null }));
    await api.request("/auth/refresh", { method: "POST" });
    await api.request("/memberships/plans");
    expect(fetchMock.mock.calls.map(([, init]) => init?.credentials)).toEqual(["include", "omit"]);
  });
});

describe("failures", () => {
  it("keeps the code, field errors and request id", async () => {
    fetchMock.mockResolvedValue(
      json(
        {
          success: false,
          message: "Validation failed",
          code: "VALIDATION_ERROR",
          errors: [
            { field: "email", message: "Invalid email address" },
            { field: "email", message: "Second message" },
          ],
          requestId: "req-1",
        },
        400,
      ),
    );
    const error = await failure(api.request("/x"));
    expect(error).toMatchObject({ code: "VALIDATION_ERROR", status: 400, requestId: "req-1" });
    expect(error.fieldErrors).toEqual({ email: "Invalid email address" });
    expect(getErrorMessage(error)).toBe("Validation failed");
  });

  it("does not show the text of a server fault", async () => {
    fetchMock.mockResolvedValue(
      json({ success: false, message: "internal detail", code: "INTERNAL_ERROR", errors: [], requestId: "req-2" }, 500),
    );
    const error = await failure(api.request("/x"));
    expect(error.isUnexpected).toBe(true);
    expect(getErrorMessage(error)).not.toContain("internal detail");
  });

  it("reports a response that is not from the API", async () => {
    fetchMock.mockResolvedValue(new Response("<html>", { status: 502, headers: { "X-Request-Id": "req-3" } }));
    expect(await failure(api.request("/x"))).toMatchObject({
      code: "INVALID_RESPONSE",
      status: 502,
      requestId: "req-3",
    });
  });

  it("never accepts a 200 without the success envelope", async () => {
    fetchMock.mockResolvedValue(json({ hello: "world" }));
    expect(await failure(api.request("/x"))).toMatchObject({ code: "INVALID_RESPONSE" });
  });

  it("reports an unreachable API", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await failure(api.request("/x"))).toMatchObject({ code: "NETWORK_ERROR", status: 0 });
  });

  it("times out", async () => {
    fetchMock.mockImplementation(hang);
    expect(await failure(api.request("/x", { timeoutMs: 20 }))).toMatchObject({ code: "TIMEOUT" });
  });

  it("passes a cancellation through as an abort, not an API error", async () => {
    fetchMock.mockImplementation(hang);
    const controller = new AbortController();
    const promise = api.request("/x", { signal: controller.signal });
    controller.abort();
    await expect(promise).rejects.toMatchObject({ name: "AbortError" });
  });
});
