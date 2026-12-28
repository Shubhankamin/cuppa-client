import type { CreditTransaction, MembershipStatus, PaymentStatus, RefundStatus } from "@/types/api";

/** The API's statuses in the customer's words. */
export const membershipStatusLabels: Record<MembershipStatus, string> = {
  PENDING_PAYMENT: "Not paid",
  SCHEDULED: "Waiting to start",
  ACTIVE: "Active",
  EXPIRED: "Ended",
  CANCELLED: "Cancelled",
  PAYMENT_FAILED: "Payment failed",
  REFUNDED: "Refunded",
};

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  CREATED: "Not paid",
  PENDING: "Being confirmed",
  SUCCEEDED: "Paid",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  PARTIALLY_REFUNDED: "Partly refunded",
  REFUNDED: "Refunded",
};

/** FAILED means our payment provider refused it and an admin will retry: nothing for the customer to do. */
export const refundStatusLabels: Record<RefundStatus, string> = {
  REQUESTED: "Being reviewed",
  PENDING: "On its way",
  PROCESSED: "Sent to your payment method",
  FAILED: "Still being processed",
  REJECTED: "Not approved",
};

export function describeCreditChange({ type, redemption }: Pick<CreditTransaction, "type" | "redemption">): string {
  const drink = redemption && `${redemption.beverage.name} at ${redemption.cafe.name}`;
  switch (type) {
    case "ALLOCATION":
      return "Membership started";
    case "REDEMPTION":
      return drink ?? "Drink";
    case "REDEMPTION_REVERSAL":
      return drink ? `Returned: ${drink}` : "Drink returned";
    case "EXPIRY":
      return "Unused credits expired";
    case "REVOCATION":
      return "Removed with your refund";
    case "ADJUSTMENT":
      return "Adjusted by Cuppa";
  }
}
