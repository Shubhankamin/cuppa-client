import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { browserPlatform } from "@/lib/auth/browser-platform";

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

it("refreshes at once when the last refresh was answered, even with a refusal", async () => {
  const refused = new ApiError({ code: "UNAUTHORIZED", message: "no", status: 401 });
  await expect(browserPlatform.guardRefresh(() => Promise.reject(refused))).rejects.toBe(refused);
  await browserPlatform.guardRefresh(async () => {});
  const task = vi.fn(async () => "done");
  void browserPlatform.guardRefresh(task);
  await vi.advanceTimersByTimeAsync(0);
  expect(task).toHaveBeenCalledOnce();
});

it("waits for a refresh whose page closed before the answer came", async () => {
  void browserPlatform.guardRefresh(() => new Promise(() => {}));
  await vi.advanceTimersByTimeAsync(500);
  const task = vi.fn(async () => "done");
  void browserPlatform.guardRefresh(task);
  await vi.advanceTimersByTimeAsync(1_400);
  expect(task).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(200);
  expect(task).toHaveBeenCalledOnce();
});
