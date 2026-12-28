import type { CheckoutResult, Membership, Payment, PaymentVerification, Purchase } from "@/types/api";
import type { ApiResponse, RequestOptions } from "./client";

interface Requester {
  request<T>(path: `/${string}`, options?: RequestOptions): Promise<ApiResponse<T>>;
}

export interface CurrentMemberships {
  active: Membership | null;
  scheduled: Membership | null;
}

/** Everything a signed-in customer can do. `api` adds the access token. */
export function createCustomerApi(api: Requester) {
  return {
    getMemberships: async (signal?: AbortSignal) =>
      (await api.request<CurrentMemberships>("/memberships/me", { signal })).data,

    /** Repeating a call with the same key returns the same order, never a second one. */
    purchase: async (planId: string, idempotencyKey: string) =>
      (
        await api.request<Purchase>("/memberships/purchase", {
          method: "POST",
          body: { planId },
          headers: { "Idempotency-Key": idempotencyKey },
        })
      ).data,

    verifyPayment: async (result: CheckoutResult) =>
      (await api.request<PaymentVerification>("/payments/verify", { method: "POST", body: result })).data,

    /** Development only: the pretend gateway's side of a payment. */
    mockCheckout: async (orderId: string, outcome: "success" | "failure") =>
      (await api.request<CheckoutResult>("/payments/mock/checkout", { method: "POST", body: { orderId, outcome } })).data,

    listPayments: (page: number, signal?: AbortSignal) =>
      api.request<Payment[]>("/payments/me", { query: { page, limit: 10 }, signal }),
  };
}

export type CustomerApi = ReturnType<typeof createCustomerApi>;
