import type {
  AppNotification,
  CreditTransaction,
  Membership,
  NotificationPreference,
  Payment,
  PaymentVerification,
  Plan,
  Purchase,
  Refund,
  RefundQuote,
  Redemption,
  RedemptionTokenStatus,
} from "../../../src/types/api";

export interface FakeRequest {
  method: string;
  path: string;
  body: Record<string, unknown> | null;
  headers: Record<string, string>;
  query: URLSearchParams;
}

export interface FakeAnswer {
  status?: number;
  data?: unknown;
  meta?: unknown;
  refuse?: { code: string; message?: string; errors?: { field?: string; message: string }[] };
}

const day = 86_400_000;
export const fromNow = (days: number) => new Date(Date.now() + days * day).toISOString();

export const plan: Plan = {
  id: "0190a7c4-0000-7000-8000-0000000000a1",
  code: "monthly",
  name: "Monthly",
  description: "8 drinks a month",
  pricePaise: 99_900,
  currency: "INR",
  credits: 8,
  durationDays: 30,
};

export function membership(overrides: Partial<Membership> = {}): Membership {
  return {
    id: "m-1",
    status: "ACTIVE",
    pricePaise: plan.pricePaise,
    currency: "INR",
    creditsGranted: 8,
    durationDays: 30,
    paidAt: fromNow(-1),
    startsAt: fromNow(-1),
    endsAt: fromNow(29),
    cancelledAt: null,
    refundedAt: null,
    createdAt: fromNow(-1),
    isFirstMembership: true,
    refundPolicy: "FIRST_MEMBERSHIP_GUARANTEE",
    refundEligibleUntil: fromNow(6),
    plan: { id: plan.id, code: plan.code, name: plan.name },
    credit: { totalCredits: 8, remainingCredits: 7, expiresAt: fromNow(29) },
    ...overrides,
  };
}

export function redemption(n: number, overrides: Partial<Redemption> = {}): Redemption {
  return {
    id: `r-${n}`,
    status: "COMPLETED",
    creditsUsed: 1,
    redeemedAt: fromNow(-n),
    reversedAt: null,
    cafe: { name: "Kaapi Lane", slug: "kaapi-lane" },
    branch: { name: "Indiranagar", locality: "Indiranagar" },
    beverage: { name: `Filter Kaapi ${n}` },
    ...overrides,
  };
}

export function notification(n: number, overrides: Partial<AppNotification> = {}): AppNotification {
  return {
    id: `n-${n}`,
    category: "MEMBERSHIP",
    type: "MEMBERSHIP_ACTIVATED",
    title: `Update ${n}`,
    body: `The body of update ${n}.`,
    data: null,
    readAt: null,
    createdAt: fromNow(-n),
    ...overrides,
  };
}

export const TERMS = "7-day First Membership Guarantee: ask within 7 days for a refund of unused credits.";

const page = (items: unknown[], query: URLSearchParams): FakeAnswer => {
  const limit = Number(query.get("limit") ?? 20);
  const number = Number(query.get("page") ?? 1);
  return {
    data: items.slice((number - 1) * limit, number * limit),
    meta: { page: number, limit, total: items.length, totalPages: Math.ceil(items.length / limit) },
  };
};

/** One customer's data, following the rules in cuppa-backend/docs/business-rules.md that the app relies on. */
export class FakeCustomer {
  active: Membership | null = null;
  scheduled: Membership | null = null;
  payments: Payment[] = [];
  history: Membership[] = [];
  credits: CreditTransaction[] = [];
  redemptions: Redemption[] = [];
  notifications: AppNotification[] = [];
  /** What the provider says next; the real mock gateway cannot answer "pending". */
  nextOutcome: "pending" | null = null;
  /** Every QR code issued, newest last. */
  readonly tokens: { id: string; secret: string; status: RedemptionTokenStatus["status"] }[] = [];
  tokenTtlSeconds = 60;
  quote: RefundQuote = {
    eligible: true,
    reason: null,
    // Not 7/8 of the price, to prove it is shown and not worked out.
    amountPaise: 87_412,
    currency: "INR",
    unusedCredits: 7,
    totalCredits: 8,
    refundEligibleUntil: fromNow(6),
  };
  preferences: NotificationPreference[] = (["ACCOUNT", "MEMBERSHIP", "PAYMENT", "REDEMPTION", "SETTLEMENT", "MARKETING"] as const).flatMap(
    (category) =>
      (["IN_APP", "EMAIL"] as const).map((channel) => ({
        category,
        channel,
        enabled: category !== "MARKETING",
        locked: category === "ACCOUNT" || category === "PAYMENT",
      })),
  );
  readonly #orders = new Map<string, Purchase>();
  readonly #results = new Map<string, "success" | "failure">();

  get orderCount() {
    return this.#orders.size;
  }

  respond({ method, path, body, headers, query }: FakeRequest): FakeAnswer | null {
    switch (`${method} ${path}`) {
      case "GET /memberships/plans":
        return { data: [plan] };
      case "GET /memberships/me":
        return { data: { active: this.active, scheduled: this.scheduled } };
      case "GET /payments/me":
        return page(this.payments, query);
      case "GET /memberships/me/history":
        return page(this.history, query);
      case "GET /memberships/me/credit-transactions":
        return page(this.credits, query);
      case "GET /redemptions/me":
        return page(this.redemptions, query);
      case "GET /notifications":
        return page(
          this.notifications.filter((item) => query.get("unread") !== "true" || !item.readAt),
          query,
        );
      case "GET /memberships/m-1/refund-quote":
        return { data: this.quote };
      case "POST /memberships/m-1/refund-request": {
        if (!this.quote.eligible) return { status: 422, refuse: { code: "UNPROCESSABLE_ENTITY", message: this.quote.reason ?? "" } };
        this.quote = { ...this.quote, eligible: false, amountPaise: 0, reason: "A refund for this membership is already in progress" };
        const refund: Refund = {
          id: "refund-1",
          status: "REQUESTED",
          amountPaise: 87_412,
          reason: String(body?.reason),
          reviewNote: null,
          createdAt: new Date().toISOString(),
          reviewedAt: null,
          processedAt: null,
        };
        this.payments[0]?.refunds.unshift(refund);
        return { status: 201, data: refund };
      }
      case "GET /notifications/unread-count":
        return { data: { unread: this.notifications.filter((item) => !item.readAt).length } };
      case "POST /notifications/read-all":
        this.notifications = this.notifications.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() }));
        return { data: { marked: 1 } };
      case "GET /notifications/preferences":
        return { data: this.preferences };
      case "PUT /notifications/preferences": {
        const [change] = body?.preferences as NotificationPreference[];
        this.preferences = this.preferences.map((item) =>
          item.category === change?.category && item.channel === change.channel ? { ...item, enabled: change.enabled } : item,
        );
        return { data: this.preferences };
      }
      case "POST /redemptions/tokens":
        return this.#issueToken();
      case "DELETE /redemptions/tokens/active": {
        const live = this.tokens.filter((item) => item.status === "ACTIVE");
        for (const token of live) token.status = "REVOKED";
        return { data: { cancelled: live.length } };
      }
      case "POST /memberships/purchase":
        return this.#purchase(headers["idempotency-key"]);
      case "POST /payments/mock/checkout": {
        const orderId = String(body?.orderId);
        const paymentId = `pay-${this.#results.size + 1}`;
        this.#results.set(paymentId, body?.outcome === "success" ? "success" : "failure");
        return { data: { orderId, paymentId, signature: "signed" } };
      }
      case "POST /payments/verify":
        return this.#verify(String(body?.orderId), String(body?.paymentId));
    }
    const read = method === "POST" && this.notifications.find((item) => path === `/notifications/${item.id}/read`);
    if (read) {
      const updated = { ...read, readAt: new Date().toISOString() };
      this.notifications = this.notifications.map((item) => (item.id === read.id ? updated : item));
      return { data: updated };
    }
    const token = method === "GET" && this.tokens.find((item) => path === `/redemptions/tokens/${item.id}`);
    if (token) return { data: this.#tokenStatus(token) };
    return null;
  }

  /** A barista scans the newest code. */
  scan() {
    const token = this.tokens.at(-1);
    if (token?.status !== "ACTIVE" || !this.active?.credit) throw new Error("no code to scan");
    token.status = "CONSUMED";
    this.active.credit.remainingCredits -= 1;
    this.redemptions.unshift(redemption(0));
  }

  #issueToken(): FakeAnswer {
    if (!this.active?.credit) return { status: 422, refuse: { code: "MEMBERSHIP_INACTIVE" } };
    for (const token of this.tokens) if (token.status === "ACTIVE") token.status = "REVOKED";
    const n = this.tokens.length + 1;
    this.tokens.push({ id: `token-${n}`, secret: `secret-token-${n}`, status: "ACTIVE" });
    return {
      status: 201,
      data: {
        id: `token-${n}`,
        token: `secret-token-${n}`,
        expiresAt: new Date(Date.now() + this.tokenTtlSeconds * 1000).toISOString(),
        ttlSeconds: this.tokenTtlSeconds,
        remainingCredits: this.active.credit.remainingCredits,
        redemptionsToday: 0,
        maxPerDay: 2,
      },
    };
  }

  #tokenStatus({ id, status }: { id: string; status: RedemptionTokenStatus["status"] }): RedemptionTokenStatus {
    const used = redemption(0);
    return {
      id,
      status,
      expiresAt: new Date().toISOString(),
      consumedAt: status === "CONSUMED" ? used.redeemedAt : null,
      redemption: status === "CONSUMED" ? used : null,
    };
  }

  /** The provider's webhook decides a pending payment. */
  decidePending(paid: boolean) {
    const payment = this.payments.find((item) => item.status === "PENDING");
    if (!payment) throw new Error("no pending payment");
    this.#apply(payment, paid);
  }

  #purchase(key: string | undefined): FakeAnswer {
    if (!key) return { status: 400, refuse: { code: "VALIDATION_ERROR" } };
    const existing = this.#orders.get(key);
    if (existing) {
      const payment = this.payments.find((item) => item.id === existing.payment.id)!;
      return {
        data: {
          ...existing,
          payment: { ...existing.payment, status: payment.status },
          membership: { ...existing.membership, status: payment.subscription.status },
        },
      };
    }
    if (this.scheduled) return { status: 409, refuse: { code: "CONFLICT" } };
    const n = this.#orders.size + 1;
    const purchase: Purchase = {
      membership: {
        id: `bought-${n}`,
        status: "PENDING_PAYMENT",
        plan: { id: plan.id, code: plan.code, name: plan.name },
        creditsGranted: plan.credits,
        durationDays: plan.durationDays,
      },
      payment: { id: `payment-${n}`, status: "CREATED", amountPaise: plan.pricePaise, currency: "INR" },
      checkout: { provider: "MOCK", orderId: `order-${n}`, amountPaise: plan.pricePaise, currency: "INR" },
      refundPolicy: { policy: "FIRST_MEMBERSHIP_GUARANTEE", windowDays: 7, terms: TERMS },
    };
    this.#orders.set(key, purchase);
    this.payments.unshift({
      id: purchase.payment.id,
      provider: "MOCK",
      amountPaise: plan.pricePaise,
      currency: "INR",
      status: "CREATED",
      method: null,
      verifiedAt: null,
      createdAt: new Date().toISOString(),
      subscription: { id: purchase.membership.id, status: "PENDING_PAYMENT", plan: { code: plan.code, name: plan.name } },
      refunds: [],
    });
    return { status: 201, data: purchase };
  }

  #verify(orderId: string, paymentId: string): FakeAnswer {
    const purchase = [...this.#orders.values()].find((item) => item.checkout.orderId === orderId)!;
    const payment = this.payments.find((item) => item.id === purchase.payment.id)!;
    let outcome: PaymentVerification["outcome"];
    if (payment.status === "SUCCEEDED") outcome = "already_paid";
    else if (this.nextOutcome === "pending") {
      payment.status = "PENDING";
      outcome = "pending";
    } else outcome = this.#apply(payment, this.#results.get(paymentId) === "success");
    const { active, scheduled } = this;
    const bought = [active, scheduled].find((item) => item?.id === payment.subscription.id);
    const verification: PaymentVerification = {
      outcome,
      id: payment.id,
      status: payment.status,
      amountPaise: payment.amountPaise,
      subscription: {
        ...payment.subscription,
        startsAt: bought?.startsAt ?? null,
        endsAt: bought?.endsAt ?? null,
        refundPolicy: "FIRST_MEMBERSHIP_GUARANTEE",
        refundEligibleUntil: bought?.refundEligibleUntil ?? null,
        credit: bought?.credit ?? null,
      },
    };
    return { status: outcome === "pending" ? 202 : 200, data: verification };
  }

  #apply(payment: Payment, paid: boolean): "activated" | "scheduled" | "auto_refunded" | "failed" {
    if (!paid) {
      payment.status = "FAILED";
      payment.subscription.status = "PAYMENT_FAILED";
      return "failed";
    }
    payment.status = "SUCCEEDED";
    const { id } = payment.subscription;
    if (this.active && this.scheduled) {
      payment.subscription.status = "CANCELLED";
      return "auto_refunded";
    }
    if (this.active) {
      payment.subscription.status = "SCHEDULED";
      this.scheduled = membership({ id, status: "SCHEDULED", startsAt: this.active.endsAt, endsAt: fromNow(59), credit: null });
      return "scheduled";
    }
    payment.subscription.status = "ACTIVE";
    this.active = membership({ id, credit: { totalCredits: 8, remainingCredits: 8, expiresAt: fromNow(30) } });
    return "activated";
  }
}
