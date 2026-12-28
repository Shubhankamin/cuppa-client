import { expect, it } from "vitest";
import { loginPath, safeNextPath } from "@/lib/auth/next-path";

it.each([
  ["/membership", "/membership"],
  ["/cafes?search=a&page=2#top", "/cafes?search=a&page=2#top"],
  [null, "/home"],
  ["", "/home"],
  ["https://evil.example", "/home"],
  ["//evil.example", "/home"],
  ["/\\evil.example", "/home"],
  ["/\t/evil.example", "/home"],
  ["javascript:alert(1)", "/home"],
])("safeNextPath(%j) is %j", (next, expected) => {
  expect(safeNextPath(next)).toBe(expected);
});

it("keeps the query of the page to return to", () => {
  const next = new URL(loginPath("/cafes?a=1&b=2"), "http://x").searchParams.get("next");
  expect(next).toBe("/cafes?a=1&b=2");
});
