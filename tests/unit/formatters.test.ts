import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime } from "@/lib/formatters/date";
import { formatPaise } from "@/lib/formatters/money";

describe("formatPaise", () => {
  it.each([
    [0, "₹0"],
    [99900, "₹999"],
    [62437, "₹624.37"],
    [62450, "₹624.50"],
    [10000000, "₹1,00,000"],
  ])("formats %i paise as %s", (paise, expected) => {
    expect(formatPaise(paise)).toBe(expected);
  });
});

describe("dates", () => {
  it("uses the India day, not the UTC day", () => {
    expect(formatDate("2026-12-28T18:29:59Z")).toBe("28 Dec 2026");
    expect(formatDate("2026-12-28T18:30:00Z")).toBe("29 Dec 2026");
  });

  it("adds the India time", () => {
    expect(formatDateTime("2026-12-28T12:00:00Z")).toMatch(/^28 Dec 2026, 5:30\spm$/i);
  });
});
