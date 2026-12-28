import type {
  AppNotification,
  CheckoutResult,
  CreditTransaction,
  Membership,
  Payment,
  PaymentVerification,
  Purchase,
  Redemption,
} from "@/types/api";
import type { ApiResponse, RequestOptions } from "./client";

interface Requester {
  request<T>(path: `/${string}`, options?: RequestOptions): Promise<ApiResponse<T>>;
}

export interface CurrentMemberships {
  active: Membership | null;
  scheduled: Membership | null;
}

export interface PageRequest {
  page: number;
  limit?: number;
}

/** Everything a signed-in customer can do. `api` adds the access token. */
export function createCustomerApi(api: Requester) {
  return {
    getMemberships: async (signal?: AbortSignal) =>
      (await api.request<CurrentMemberships>("/memberships/me", { signal })).data,

    /** Every membership bought, newest first. Unpaid attempts are left out by the API. */
    listMemberships: ({ page, limit = 10 }: PageRequest, signal?: AbortSignal) =>
      api.request<Membership[]>("/memberships/me/history", { query: { page, limit }, signal }),

    listCreditTransactions: ({ page, limit = 10 }: PageRequest, signal?: AbortSignal) =>
      api.request<CreditTransaction[]>("/memberships/me/credit-transactions", { query: { page, limit }, signal }),

    listRedemptions: ({ page, limit = 10 }: PageRequest, signal?: AbortSignal) =>
      api.request<Redemption[]>("/redemptions/me", { query: { page, limit }, signal }),

    listNotifications: ({ page, limit = 10, unread }: PageRequest & { unread?: boolean }, signal?: AbortSignal) =>
      api.request<AppNotification[]>("/notifications", { query: { page, limit, unread: unread || undefined }, signal }),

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

    listPayments: ({ page, limit = 10 }: PageRequest, signal?: AbortSignal) =>
      api.request<Payment[]>("/payments/me", { query: { page, limit }, signal }),
  };
}

export type CustomerApi = ReturnType<typeof createCustomerApi>;
