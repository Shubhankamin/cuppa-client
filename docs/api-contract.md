# Customer API contract

What `cuppa-client` may rely on. Checked on 2026-12-28 against `cuppa-backend`: its docs
(`README.md`, `docs/api-documentation.md`, `docs/business-rules.md`), `src/docs/openapi.ts`,
and, because the docs give few response schemas, the services that build each response.
It was first read from source. Confirmed since with live requests: every authentication endpoint,
and all of the public ones (Phases 2 and 3),
buying a membership (Phase 4), and the account, refund request, notification and QR token endpoints
(Phases 5 to 7). Not confirmed live: a scanned code, `pending`, `auto_refunded`, and a reviewed refund.

If this file and the backend disagree, the backend wins: fix this file.

Base URL: `http://localhost:4000/api/v1` (`NEXT_PUBLIC_API_URL`).

## 1. Endpoints

"Auth" limit = the strict per-IP limiter shared by all endpoints marked so
(default 20 requests per 15 minutes). Everything else shares the global limiter
(default 120 requests per minute per IP).

### Public

| Method | Path | Request | Response `data` | Cache |
| --- | --- | --- | --- | --- |
| GET | `/merchants/cafes` | `?search=` (1–100) `&locality=` (exact, 2–120) `&page=&limit=` | `CafeSummary[]` + `meta` | 60 s |
| GET | `/merchants/cafes/:slug` | – | `CafeDetail`; 404 `NOT_FOUND` | 60 s |
| GET | `/beverages/categories` | – | `BeverageCategory[]` | 300 s |
| GET | `/memberships/plans` | – | `Plan[]` | 60 s |

### Authentication

| Method | Path | Request | Response `data` | Limit |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | `{ email, password (8–128), fullName (≤120), phone?, client: "web" }` | 201 `AuthSession` | Auth |
| POST | `/auth/login` | `{ email, password, client: "web" }` | `AuthSession` | Auth |
| POST | `/auth/refresh` | cookie | `AccessToken` (no user) | **Auth** |
| POST | `/auth/logout` | cookie | `null`, always 200 | – |
| POST | `/auth/logout-all` | Bearer | `{ revokedSessions }` | – |
| GET | `/auth/me` | Bearer | `{ user: User }` | – |
| POST | `/auth/change-password` | Bearer `{ currentPassword, newPassword }` | `{ revokedSessions }` | Auth |
| POST | `/auth/password/forgot` | `{ email }` | 202 `null`, same for every email | Auth |
| POST | `/auth/password/reset` | `{ token, newPassword }` | `{ revokedSessions }` | Auth |
| POST | `/auth/email/verify` | `{ token }` | `{ email, emailVerifiedAt }` | Auth |
| POST | `/auth/email/resend` | Bearer | 202 `{ sentTo, expiresInSeconds }` | Auth |

### Account (Bearer)

| Method | Path | Request | Response `data` |
| --- | --- | --- | --- |
| GET | `/users/me` | – | `Account` |
| PATCH | `/users/me` | any of `{ fullName, displayName, avatarUrl, dateOfBirth }`, at least one | `Account` |
| POST | `/users/me/phone` | `{ phone }`, `+919876543210` format | 202 `{ phone, expiresInSeconds, resendAfterSeconds }` |
| POST | `/users/me/phone/verify` | `{ code }`, 6 digits | `{ phone, phoneVerifiedAt }` |

Both phone endpoints use the Auth limit.

### Memberships and payments (Bearer, `CUSTOMER`)

| Method | Path | Request | Response `data` |
| --- | --- | --- | --- |
| GET | `/memberships/me` | – | `{ active: Membership \| null, scheduled: Membership \| null }` |
| GET | `/memberships/me/history` | page | `Membership[]` + `meta` (unpaid attempts excluded) |
| GET | `/memberships/me/credit-transactions` | page, `?subscriptionId=` | `CreditTransaction[]` + `meta` |
| POST | `/memberships/purchase` | `Idempotency-Key` header, `{ planId }` | `Purchase`; 201 new, 200 replayed |
| GET | `/memberships/:id/refund-quote` | – | `RefundQuote` |
| POST | `/memberships/:id/refund-request` | `{ reason (3–500) }` | 201 `Refund` |
| POST | `/payments/mock/checkout` | `{ orderId, outcome: "success" \| "failure" }` | `CheckoutResult` (development only) |
| POST | `/payments/verify` | `CheckoutResult` | `PaymentVerification`; 202 when `pending` |
| GET | `/payments/me` | page | `Payment[]` + `meta` |

### Redemptions (Bearer, `CUSTOMER`)

| Method | Path | Request | Response `data` |
| --- | --- | --- | --- |
| POST | `/redemptions/tokens` | – | 201 `RedemptionToken`, `no-store` |
| GET | `/redemptions/tokens/:id` | – | `RedemptionTokenStatus` |
| DELETE | `/redemptions/tokens/active` | – | `{ cancelled }` |
| GET | `/redemptions/me` | page | `Redemption[]` + `meta` |

### Notifications (Bearer)

| Method | Path | Request | Response `data` |
| --- | --- | --- | --- |
| GET | `/notifications` | page, `?unread=true&category=` | `Notification[]` + `meta` |
| GET | `/notifications/unread-count` | – | `{ unread }` |
| POST | `/notifications/:id/read` | – | `Notification` |
| POST | `/notifications/read-all` | – | `{ marked }` |
| GET / PUT | `/notifications/preferences` | PUT `{ preferences: [{ category, channel, enabled }] }` (1–12) | `NotificationPreference[]` |

Never called from this app: `/payments/webhooks/*`, `/redemptions/redeem`,
`/redemptions/cafes/*`, `/redemptions/:id/reverse`, `/merchant/*`, `/admin/*`.

## 2. Types

Dates are ISO 8601 UTC strings. Money is integer paise.

```ts
type SuccessEnvelope<T> = { success: true; message: string; data: T; meta?: PageMeta };
type ErrorEnvelope = {
  success: false; message: string; code: string;
  errors: { field?: string; message: string; code?: string }[];
  requestId?: string;
};
type PageMeta = { page: number; limit: number; total: number; totalPages: number };

// Catalogue
type BranchStatus = 'ACTIVE' | 'TEMPORARILY_CLOSED';
type CafeSummary = {
  id: string; name: string; slug: string; description: string | null; logoUrl: string | null;
  redeemableBeverageCount: number;
  branches: { id: string; name: string; locality: string; latitude: number | null; longitude: number | null; status: BranchStatus }[];
};
type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
type Branch = CafeSummary['branches'][number] & {
  addressLine1: string; addressLine2: string | null; city: string; state: string; postalCode: string;
  phone: string | null; timezone: string;
  // Several windows a day are possible. closesAt earlier than opensAt runs past midnight.
  operatingHours: { dayOfWeek: DayOfWeek; opensAt: string; closesAt: string }[]; // "HH:MM"
};
type MenuItem = {
  id: string; name: string; description: string | null; imageUrl: string | null; pricePaise: number;
  category: { name: string; slug: string }; creditCost: number | null;
};
type CafeDetail = Omit<CafeSummary, 'branches' | 'redeemableBeverageCount'> & {
  contactPhone: string | null; branches: Branch[]; menu: MenuItem[];
};
type BeverageCategory = { id: string; name: string; slug: string; description: string | null };
type Plan = {
  id: string; code: string; name: string; description: string | null;
  pricePaise: number; currency: string; credits: number; durationDays: number;
};

// Auth and account
type Role = 'CUSTOMER' | 'MERCHANT_OWNER' | 'MERCHANT_MANAGER' | 'MERCHANT_STAFF' | 'SUPER_ADMIN';
type User = {
  id: string; email: string; emailVerifiedAt: string | null;
  phone: string | null; phoneVerifiedAt: string | null;
  status: 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
  createdAt: string; roles: Role[];
  profile: { fullName: string; displayName: string | null; avatarUrl: string | null } | null;
};
// GET /users/me adds dateOfBirth (YYYY-MM-DD); /auth/me does not have it.
type Account = Omit<User, 'profile'> & {
  profile: (NonNullable<User['profile']> & { dateOfBirth: string | null }) | null;
};
type AccessToken = { accessToken: string; tokenType: 'Bearer'; expiresIn: number };
type AuthSession = AccessToken & { user: User };

// Memberships
type MembershipStatus =
  | 'PENDING_PAYMENT' | 'SCHEDULED' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'PAYMENT_FAILED' | 'REFUNDED';
type RefundPolicy = 'FIRST_MEMBERSHIP_GUARANTEE' | 'NO_REFUND';
type Membership = {
  id: string; status: MembershipStatus; pricePaise: number; currency: string;
  creditsGranted: number; durationDays: number;
  paidAt: string | null; startsAt: string | null; endsAt: string | null;
  cancelledAt: string | null; refundedAt: string | null; createdAt: string;
  isFirstMembership: boolean; refundPolicy: RefundPolicy; // final once paid
  refundEligibleUntil: string | null;
  plan: { id: string; code: string; name: string };
  credit: { totalCredits: number; remainingCredits: number; expiresAt: string } | null; // null until activated
};
type CreditTransaction = {
  id: string; subscriptionId: string;
  type: 'ALLOCATION' | 'REDEMPTION' | 'REDEMPTION_REVERSAL' | 'EXPIRY' | 'REVOCATION' | 'ADJUSTMENT';
  amount: number; balanceAfter: number; reason: string | null; createdAt: string; // amount is signed
  redemption: {
    id: string; redeemedAt: string; cafe: { name: string; slug: string };
    branch: { name: string }; beverage: { name: string };
  } | null;
};

// Payments
type PaymentStatus =
  | 'CREATED' | 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED' | 'PARTIALLY_REFUNDED' | 'REFUNDED';
type Provider = 'MOCK' | 'RAZORPAY' | 'CASHFREE';
type Purchase = {
  membership: { id: string; status: MembershipStatus; plan: Membership['plan']; creditsGranted: number; durationDays: number };
  payment: { id: string; status: PaymentStatus; amountPaise: number; currency: string };
  checkout: { provider: Provider; orderId: string; amountPaise: number; currency: string };
  refundPolicy: { policy: RefundPolicy; windowDays: number; terms: string };
};
type CheckoutResult = { orderId: string; paymentId: string; signature: string };
type PaymentVerification = {
  outcome: 'activated' | 'scheduled' | 'auto_refunded' | 'already_paid' | 'failed' | 'pending';
  id: string; status: PaymentStatus; amountPaise: number; // id is ours, not the gateway's
  subscription: {
    id: string; status: MembershipStatus; startsAt: string | null; endsAt: string | null;
    refundPolicy: RefundPolicy; refundEligibleUntil: string | null;
    plan: { code: string; name: string };
    credit: { totalCredits: number; remainingCredits: number } | null;
  };
};
type RefundStatus = 'REQUESTED' | 'PENDING' | 'PROCESSED' | 'FAILED' | 'REJECTED';
type Refund = {
  id: string; status: RefundStatus; amountPaise: number; reason: string | null; reviewNote: string | null;
  createdAt: string; reviewedAt: string | null; processedAt: string | null;
  creditsRevoked?: number | null; // only in the refund-request response
};
type Payment = {
  id: string; provider: Provider; amountPaise: number; currency: string; status: PaymentStatus;
  method: string | null; verifiedAt: string | null; createdAt: string;
  subscription: { id: string; status: MembershipStatus; plan: { code: string; name: string } };
  refunds: Refund[];
};
type RefundQuote = {
  eligible: boolean; reason: string | null; amountPaise: number; currency: string;
  unusedCredits: number; totalCredits: number; refundEligibleUntil: string | null;
};

// Redemptions
type RedemptionToken = {
  id: string; token: string; expiresAt: string; ttlSeconds: number;
  remainingCredits: number; redemptionsToday: number; maxPerDay: number;
};
type RedemptionTokenStatus = {
  id: string; status: 'ACTIVE' | 'EXPIRED' | 'CONSUMED' | 'REVOKED';
  expiresAt: string; consumedAt: string | null;
  redemption: {
    id: string; creditsUsed: number; redeemedAt: string;
    cafe: { name: string }; branch: { name: string }; beverage: { name: string };
  } | null;
};
type Redemption = {
  id: string; status: 'COMPLETED' | 'REVERSED'; creditsUsed: number;
  redeemedAt: string; reversedAt: string | null;
  cafe: { name: string; slug: string }; branch: { name: string; locality: string }; beverage: { name: string };
};

// Notifications
type NotificationCategory = 'ACCOUNT' | 'MEMBERSHIP' | 'PAYMENT' | 'REDEMPTION' | 'SETTLEMENT' | 'MARKETING';
type Notification = {
  id: string; category: NotificationCategory; type: string; title: string; body: string;
  data: Record<string, unknown> | null; readAt: string | null; createdAt: string;
};
type NotificationPreference = {
  category: NotificationCategory; channel: 'IN_APP' | 'EMAIL'; enabled: boolean; locked: boolean;
};
```

## 3. Error codes to handle

| Code | Status | Where | What the app does |
| --- | --- | --- | --- |
| `VALIDATION_ERROR` | 400 | any | Map `errors[].field` to form fields |
| `UNAUTHORIZED` | 401 | any | Refresh once and retry once, except login, refresh and change-password (§4) |
| `FORBIDDEN` | 403 | any | "This account can't do that"; also an inactive account at login |
| `EMAIL_NOT_VERIFIED` | 403 | purchase | Verification notice with resend |
| `NOT_FOUND` | 404 | any | Not-found page; on mock checkout, start a new purchase |
| `CONFLICT` | 409 | register, purchase, phone | Depends on the endpoint |
| `ALREADY_VERIFIED` | 409 | resend, phone | Reload the user |
| `UNPROCESSABLE_ENTITY` | 422 | refund request, preferences | Reload the quote or preferences |
| `INVALID_LINK`, `LINK_EXPIRED` | 400 | verify, reset | Offer a new link |
| `INVALID_CODE`, `TOO_MANY_ATTEMPTS`, `CODE_EXPIRED`, `NO_CODE` | 400 | phone | `errors[0].message` = attempts left for `INVALID_CODE` |
| `MEMBERSHIP_INACTIVE`, `INSUFFICIENT_CREDITS`, `DAILY_LIMIT_REACHED` | 422 | QR token | An explanation in place of a QR code |
| `TRY_AGAIN_LATER` | 429 | resend, phone | Countdown from `errors[0].message` (seconds) |
| `RATE_LIMITED` | 429 | any | Wait and retry. Never treated as signed out |
| `PAYMENT_GATEWAY_ERROR` | 502 | purchase, verify | Retry with the same key or result |
| `EMAIL_UNAVAILABLE`, `SMS_UNAVAILABLE`, `SERVICE_UNAVAILABLE` | 503 | – | "Try again in a few minutes" |
| `INTERNAL_ERROR` | 500 | any | Generic message with `requestId` |

## 4. Behaviour the docs do not spell out

Found in the source; each one changes how the client must be written.

1. **`/auth/refresh` counts towards the Auth limit.** The docs' list of limited endpoints leaves
   it out. Every page load that refreshes spends one of 20 requests per 15 minutes per IP,
   shared with login and register, by everyone on the same Wi-Fi.
2. **A wrong current password is `401 UNAUTHORIZED`**, the same code as an expired token.
   Refresh-and-retry must be off for `change-password`; refresh beforehand if the token is
   about to expire, then read a 401 as "wrong password".
3. **Replaying an `Idempotency-Key` can return an order that is already paid.** Check
   `payment.status` before opening checkout.
4. **A failed payment can be paid again on the same order**: the same key, no new purchase.
5. **`pending` cannot be resolved from `/memberships/me` alone.** That endpoint never shows a
   failed or auto-refunded payment, so also check `/payments/me` for the payment `id`.
6. **`REVOKED` is a normal QR status.** Opening the redeem screen in a second tab or on another
   phone revokes the first code.
7. **Issuing a token has a side effect** (it revokes the last one), so it must be a mutation, not
   a query or a bare effect, which React Strict Mode would run twice.
8. **The refund amount is recomputed at approval**, so the quote is an estimate.

## 5. Gaps

Nothing here blocks Phase 1 to 3. "Workaround" is what the client does unless the backend changes.

| # | Gap | Effect | Workaround | Backend change that would fix it |
| --- | --- | --- | --- | --- |
| 1 | Refresh shares the login limiter | Customers on café Wi-Fi can be locked out of signing in | Skip refresh on public pages for visitors who never signed in | A separate, higher limit for `/auth/refresh` |
| 2 | No grace period on refresh reuse | A page closed mid-refresh can sign the customer out | One refresh at a time; it outlives its page, and the next page waits up to 2 s for it | Accept the last token again for about 10 s |
| 3 | One refresh cookie for all three web apps | Signing in to an admin app replaces the customer session | Role check with a clear message; separate browser profiles in development | A cookie name per app |
| 4 | No café photos, only `logoUrl` | Café pages cannot be photography-led with real pictures | Logo, or the café name set in type. Never a stock photo presented as the café | `coverImageUrl` or an image list on the café |
| 5 | No "featured" flag | Homepage cafés are the first alphabetically | Title the section "Cafés on Cuppa", not "Featured" | `isFeatured` and a sort order |
| 6 | No list of localities; no filter by category, open now or distance | The API cannot sort by distance | One search box covering café and locality; distances worked out in the browser over the full list; category filter inside a café's menu only | `GET /merchants/localities`, and location search ([change request](backend-change-request-places.md), 4) |
| 7 | Refund terms are not on `/memberships/plans` | Exact terms exist only after `POST /memberships/purchase` | Explain the published policy on plan pages; show the exact `refundPolicy.terms` at the review step, before payment | A public refund-policy field |
| 8 | Plans have no features or eligibility fields | Comparison shows name, description, price, credits and validity only | Show only those | Fields on the plan, if wanted |
| 9 | Daily limits and refund window are settings with no public endpoint | Public copy ("2 a day, 1 per café, 7 days") goes stale if an admin changes them | Keep the copy in one config file; use `maxPerDay` from the token where present | Public read-only settings endpoint |
| 10 | No customer endpoint for one redemption, payment or membership | Detail views cannot be loaded by id | Details open from the list row already loaded | `GET /redemptions/:id`, `GET /payments/:id` |
| 11 | `/payments/me` has no `orderId`, gateway reference or failure reason | An unpaid order cannot be resumed on another device; no failure detail | Use our payment `id` as the reference; keep the key in the tab until the purchase ends | Add those fields |
| 12 | The mock gateway cannot produce `pending` | Cannot be tested end to end | Test with a stubbed network response | `outcome: "pending"` on mock checkout |
| 13 | A queued membership and a reused key are both `CONFLICT` | Cannot be told apart by `code` | Check `/memberships/me` before checkout | A distinct code, e.g. `MEMBERSHIP_ALREADY_QUEUED` |
| 14 | No email change, avatar upload, session list or account deletion | Not offered | Leave out | New endpoints, if wanted |
| 15 | No Google Place ID or rating on a branch | Google ratings cannot be shown | None: never match by name | [Change request](backend-change-request-places.md), 2 and 3 |
