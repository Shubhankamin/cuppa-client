import type { CheckoutResult, Purchase } from "@/types/api";
import type { PaymentGateway } from "./gateway";

export interface MockCheckout {
  checkout: Purchase["checkout"];
  finish(result: CheckoutResult): void;
  fail(error: unknown): void;
}

let current: MockCheckout | null = null;
const listeners = new Set<() => void>();

function set(next: MockCheckout | null) {
  current = next;
  for (const listener of listeners) listener();
}

/** Lets MockCheckoutDialog stand in for a provider's own payment window. */
export const mockCheckoutStore = {
  get: () => current,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
};

export const mockGateway: PaymentGateway = {
  openCheckout: (checkout) =>
    new Promise<CheckoutResult>((resolve, reject) => {
      set({
        checkout,
        finish(result) {
          set(null);
          resolve(result);
        },
        fail(error) {
          set(null);
          reject(error);
        },
      });
    }),
};
