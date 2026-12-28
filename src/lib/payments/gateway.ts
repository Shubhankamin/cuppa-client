import type { CheckoutResult, Provider, Purchase } from "@/types/api";
import { mockGateway } from "./mock";

/**
 * One payment provider's checkout. To add Razorpay or Cashfree, write an adapter that opens
 * its window and returns what the API's POST /payments/verify expects, and list it below.
 */
export interface PaymentGateway {
  /** Resolves when the provider reports an attempt, paid or not: only the API knows which. */
  openCheckout(checkout: Purchase["checkout"]): Promise<CheckoutResult>;
}

/** The customer closed the provider's window without trying to pay. */
export class CheckoutClosedError extends Error {}

const gateways: Partial<Record<Provider, PaymentGateway>> = { MOCK: mockGateway };

export function getPaymentGateway(provider: Provider): PaymentGateway {
  const gateway = gateways[provider];
  if (!gateway) throw new Error(`No checkout for payment provider ${provider}`);
  return gateway;
}
