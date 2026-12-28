import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { shouldRetry } from "@/lib/query/client";

const error = (status: number, code = "X") => new ApiError({ code, message: "", status });

describe("shouldRetry", () => {
  it("retries network failures and server faults, twice at most", () => {
    expect(shouldRetry(0, error(0, "NETWORK_ERROR"))).toBe(true);
    expect(shouldRetry(1, error(503))).toBe(true);
    expect(shouldRetry(2, error(503))).toBe(false);
  });

  it.each([400, 401, 403, 404, 409, 422, 429])("does not retry %i", (status) => {
    expect(shouldRetry(0, error(status))).toBe(false);
  });
});
