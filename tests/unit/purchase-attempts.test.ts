import { beforeEach, describe, expect, it } from "vitest";
import { purchaseAttempts } from "@/lib/payments/attempts";

describe("purchase attempts", () => {
  beforeEach(() => sessionStorage.clear());

  it("keeps one key per attempt, and makes a new one after it ends", () => {
    const { key } = purchaseAttempts.getOrCreate("u1", "p1");
    expect(key).toMatch(/^[0-9a-f-]{36}$/);
    expect(purchaseAttempts.getOrCreate("u1", "p1").key).toBe(key);
    purchaseAttempts.clear("u1", "p1");
    expect(purchaseAttempts.getOrCreate("u1", "p1").key).not.toBe(key);
  });

  it("does not share attempts between customers or plans", () => {
    const { key } = purchaseAttempts.getOrCreate("u1", "p1");
    expect(purchaseAttempts.getOrCreate("u2", "p1").key).not.toBe(key);
    expect(purchaseAttempts.getOrCreate("u1", "p2").key).not.toBe(key);
  });

  it("ignores stored values it does not understand", () => {
    sessionStorage.setItem("cuppa.purchase.u1.p1", "{broken");
    expect(purchaseAttempts.get("u1", "p1")).toBeNull();
  });
});
