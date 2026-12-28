import type {
  Account,
  AppNotification,
  CheckoutResult,
  CreditTransaction,
  Membership,
  NotificationPreference,
  Payment,
  PaymentVerification,
  Purchase,
  Refund,
  RefundQuote,
  Redemption,
  RedemptionToken,
  RedemptionTokenStatus,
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

export interface ProfileUpdate {
  fullName: string;
  displayName: string | null;
  /** YYYY-MM-DD */
  dateOfBirth: string | null;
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

    /**
     * A new QR code. It cancels the one before it, so call this only when the customer asks.
     * The token is a secret: keep it out of caches, storage, logs and addresses.
     */
    issueRedemptionToken: async () =>
      (await api.request<RedemptionToken>("/redemptions/tokens", { method: "POST" })).data,

    getRedemptionToken: async (id: string, signal: AbortSignal) =>
      (await api.request<RedemptionTokenStatus>(`/redemptions/tokens/${encodeURIComponent(id)}`, { signal })).data,

    /** Cancels whichever code is current, even one shown on another device. */
    cancelRedemptionToken: async () =>
      (await api.request<{ cancelled: number }>("/redemptions/tokens/active", { method: "DELETE" })).data,

    listNotifications: ({ page, limit = 10, unread }: PageRequest & { unread?: boolean }, signal?: AbortSignal) =>
      api.request<AppNotification[]>("/notifications", { query: { page, limit, unread: unread || undefined }, signal }),

    /** What a refund would pay today. The API works it out again when it is approved. */
    getRefundQuote: async (membershipId: string, signal?: AbortSignal) =>
      (await api.request<RefundQuote>(`/memberships/${encodeURIComponent(membershipId)}/refund-quote`, { signal })).data,

    requestRefund: async (membershipId: string, reason: string) =>
      (
        await api.request<Refund>(`/memberships/${encodeURIComponent(membershipId)}/refund-request`, {
          method: "POST",
          body: { reason },
        })
      ).data,

    getUnreadCount: async (signal?: AbortSignal) =>
      (await api.request<{ unread: number }>("/notifications/unread-count", { signal })).data.unread,

    markNotificationRead: async (id: string) =>
      (await api.request<AppNotification>(`/notifications/${encodeURIComponent(id)}/read`, { method: "POST" })).data,

    markAllNotificationsRead: () => api.request<{ marked: number }>("/notifications/read-all", { method: "POST" }),

    getNotificationPreferences: async (signal?: AbortSignal) =>
      (await api.request<NotificationPreference[]>("/notifications/preferences", { signal })).data,

    /** Changes only the preferences given, and returns them all. */
    updateNotificationPreferences: async (preferences: Pick<NotificationPreference, "category" | "channel" | "enabled">[]) =>
      (
        await api.request<NotificationPreference[]>("/notifications/preferences", {
          method: "PUT",
          body: { preferences },
        })
      ).data,

    getAccount: async (signal?: AbortSignal) => (await api.request<Account>("/users/me", { signal })).data,

    updateProfile: async (update: ProfileUpdate) =>
      (await api.request<Account>("/users/me", { method: "PATCH", body: update })).data,

    sendPhoneCode: async (phone: string) =>
      (
        await api.request<{ phone: string; expiresInSeconds: number; resendAfterSeconds: number }>("/users/me/phone", {
          method: "POST",
          body: { phone },
        })
      ).data,

    verifyPhone: async (code: string) =>
      (
        await api.request<{ phone: string; phoneVerifiedAt: string }>("/users/me/phone/verify", {
          method: "POST",
          body: { code },
        })
      ).data,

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
