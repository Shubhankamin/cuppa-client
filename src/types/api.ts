/**
 * Cuppa API types, from docs/api-contract.md. Dates are ISO 8601 UTC strings and
 * money is integer paise. No React or Next.js here: the mobile app will share these.
 */

export type SuccessEnvelope<T> = { success: true; message: string; data: T; meta?: PageMeta };
export type ErrorEnvelope = {
  success: false; message: string; code: string;
  errors: { field?: string; message: string; code?: string }[];
  requestId?: string;
};
export type PageMeta = { page: number; limit: number; total: number; totalPages: number };

// Catalogue
export type BranchStatus = 'ACTIVE' | 'TEMPORARILY_CLOSED';
export type CafeSummary = {
  id: string; name: string; slug: string; description: string | null; logoUrl: string | null;
  redeemableBeverageCount: number;
  branches: { id: string; name: string; locality: string; latitude: number | null; longitude: number | null; status: BranchStatus }[];
};
export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
export type Branch = CafeSummary['branches'][number] & {
  addressLine1: string; addressLine2: string | null; city: string; state: string; postalCode: string;
  phone: string | null; timezone: string;
  // Several windows a day are possible. closesAt earlier than opensAt runs past midnight.
  operatingHours: { dayOfWeek: DayOfWeek; opensAt: string; closesAt: string }[]; // "HH:MM"
};
export type MenuItem = {
  id: string; name: string; description: string | null; imageUrl: string | null; pricePaise: number;
  category: { name: string; slug: string }; creditCost: number | null;
};
export type CafeDetail = Omit<CafeSummary, 'branches' | 'redeemableBeverageCount'> & {
  contactPhone: string | null; branches: Branch[]; menu: MenuItem[];
};
export type BeverageCategory = { id: string; name: string; slug: string; description: string | null };
export type Plan = {
  id: string; code: string; name: string; description: string | null;
  pricePaise: number; currency: string; credits: number; durationDays: number;
};

// Auth and account
export type Role = 'CUSTOMER' | 'MERCHANT_OWNER' | 'MERCHANT_MANAGER' | 'MERCHANT_STAFF' | 'SUPER_ADMIN';
export type User = {
  id: string; email: string; emailVerifiedAt: string | null;
  phone: string | null; phoneVerifiedAt: string | null;
  status: 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
  createdAt: string; roles: Role[];
  profile: { fullName: string; displayName: string | null; avatarUrl: string | null } | null;
};
// GET /users/me adds dateOfBirth (YYYY-MM-DD); /auth/me does not have it.
export type Account = Omit<User, 'profile'> & {
  profile: (NonNullable<User['profile']> & { dateOfBirth: string | null }) | null;
};
export type AccessToken = { accessToken: string; tokenType: 'Bearer'; expiresIn: number };
export type AuthSession = AccessToken & { user: User };

// Memberships
export type MembershipStatus =
  | 'PENDING_PAYMENT' | 'SCHEDULED' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'PAYMENT_FAILED' | 'REFUNDED';
export type RefundPolicy = 'FIRST_MEMBERSHIP_GUARANTEE' | 'NO_REFUND';
export type Membership = {
  id: string; status: MembershipStatus; pricePaise: number; currency: string;
  creditsGranted: number; durationDays: number;
  paidAt: string | null; startsAt: string | null; endsAt: string | null;
  cancelledAt: string | null; refundedAt: string | null; createdAt: string;
  isFirstMembership: boolean; refundPolicy: RefundPolicy; // final once paid
  refundEligibleUntil: string | null;
  plan: { id: string; code: string; name: string };
  credit: { totalCredits: number; remainingCredits: number; expiresAt: string } | null; // null until activated
};
export type CreditTransaction = {
  id: string; subscriptionId: string;
  type: 'ALLOCATION' | 'REDEMPTION' | 'REDEMPTION_REVERSAL' | 'EXPIRY' | 'REVOCATION' | 'ADJUSTMENT';
  amount: number; balanceAfter: number; reason: string | null; createdAt: string; // amount is signed
  redemption: {
    id: string; redeemedAt: string; cafe: { name: string; slug: string };
    branch: { name: string }; beverage: { name: string };
  } | null;
};

// Payments
export type PaymentStatus =
  | 'CREATED' | 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED' | 'PARTIALLY_REFUNDED' | 'REFUNDED';
export type Provider = 'MOCK' | 'RAZORPAY' | 'CASHFREE';
export type Purchase = {
  membership: { id: string; status: MembershipStatus; plan: Membership['plan']; creditsGranted: number; durationDays: number };
  payment: { id: string; status: PaymentStatus; amountPaise: number; currency: string };
  checkout: { provider: Provider; orderId: string; amountPaise: number; currency: string };
  refundPolicy: { policy: RefundPolicy; windowDays: number; terms: string };
};
export type CheckoutResult = { orderId: string; paymentId: string; signature: string };
export type PaymentVerification = {
  outcome: 'activated' | 'scheduled' | 'auto_refunded' | 'already_paid' | 'failed' | 'pending';
  id: string; status: PaymentStatus; amountPaise: number; // id is ours, not the gateway's
  subscription: {
    id: string; status: MembershipStatus; startsAt: string | null; endsAt: string | null;
    refundPolicy: RefundPolicy; refundEligibleUntil: string | null;
    plan: { code: string; name: string };
    credit: { totalCredits: number; remainingCredits: number } | null;
  };
};
export type RefundStatus = 'REQUESTED' | 'PENDING' | 'PROCESSED' | 'FAILED' | 'REJECTED';
export type Refund = {
  id: string; status: RefundStatus; amountPaise: number; reason: string | null; reviewNote: string | null;
  createdAt: string; reviewedAt: string | null; processedAt: string | null;
  creditsRevoked?: number | null; // only in the refund-request response
};
export type Payment = {
  id: string; provider: Provider; amountPaise: number; currency: string; status: PaymentStatus;
  method: string | null; verifiedAt: string | null; createdAt: string;
  subscription: { id: string; status: MembershipStatus; plan: { code: string; name: string } };
  refunds: Refund[];
};
export type RefundQuote = {
  eligible: boolean; reason: string | null; amountPaise: number; currency: string;
  unusedCredits: number; totalCredits: number; refundEligibleUntil: string | null;
};

// Redemptions
export type RedemptionToken = {
  id: string; token: string; expiresAt: string; ttlSeconds: number;
  remainingCredits: number; redemptionsToday: number; maxPerDay: number;
};
export type RedemptionTokenStatus = {
  id: string; status: 'ACTIVE' | 'EXPIRED' | 'CONSUMED' | 'REVOKED';
  expiresAt: string; consumedAt: string | null;
  redemption: {
    id: string; creditsUsed: number; redeemedAt: string;
    cafe: { name: string }; branch: { name: string }; beverage: { name: string };
  } | null;
};
export type Redemption = {
  id: string; status: 'COMPLETED' | 'REVERSED'; creditsUsed: number;
  redeemedAt: string; reversedAt: string | null;
  cafe: { name: string; slug: string }; branch: { name: string; locality: string }; beverage: { name: string };
};

// Notifications
export type NotificationCategory = 'ACCOUNT' | 'MEMBERSHIP' | 'PAYMENT' | 'REDEMPTION' | 'SETTLEMENT' | 'MARKETING';
export type AppNotification = {
  id: string; category: NotificationCategory; type: string; title: string; body: string;
  data: Record<string, unknown> | null; readAt: string | null; createdAt: string;
};
export type NotificationPreference = {
  category: NotificationCategory; channel: 'IN_APP' | 'EMAIL'; enabled: boolean; locked: boolean;
};
