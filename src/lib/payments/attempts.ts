import type { CheckoutResult } from "@/types/api";

/**
 * One try at buying a plan, kept in this tab so a reload continues it instead of starting
 * a second order. `result` is a payment the API has not confirmed yet: it must be verified
 * before paying again, or the customer could pay twice. Neither is a credential: both are
 * useless without the customer's own login.
 */
export interface PurchaseAttempt {
  key: string;
  result?: CheckoutResult;
}

const storageKey = (userId: string, planId: string) => `cuppa.purchase.${userId}.${planId}`;

export const purchaseAttempts = {
  get(userId: string, planId: string): PurchaseAttempt | null {
    try {
      const value: unknown = JSON.parse(sessionStorage.getItem(storageKey(userId, planId)) ?? "null");
      return typeof value === "object" && value !== null && "key" in value ? (value as PurchaseAttempt) : null;
    } catch {
      return null;
    }
  },
  getOrCreate(userId: string, planId: string): PurchaseAttempt {
    const existing = purchaseAttempts.get(userId, planId);
    if (existing) return existing;
    const attempt = { key: crypto.randomUUID() };
    purchaseAttempts.save(userId, planId, attempt);
    return attempt;
  },
  save(userId: string, planId: string, attempt: PurchaseAttempt) {
    try {
      sessionStorage.setItem(storageKey(userId, planId), JSON.stringify(attempt));
    } catch {
      // Storage is off or full: buying still works, but a reload starts again.
    }
  },
  clear(userId: string, planId: string) {
    try {
      sessionStorage.removeItem(storageKey(userId, planId));
    } catch {
      // Nothing was stored.
    }
  },
};
