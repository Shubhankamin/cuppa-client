type Page = { page: number; limit?: number };

/**
 * Every query key. Invalidating a prefix covers what is under it: `memberships.all`
 * also refreshes history and credits. QR tokens are deliberately absent: a token is
 * a secret and must never enter the query cache.
 */
export const queryKeys = {
  cafes: {
    all: ["cafes"],
    everything: ["cafes", "everything"],
    list: (filters: { search?: string; locality?: string } & Page) => ["cafes", "list", filters],
  },
  plans: ["plans"],
  account: { all: ["account"] },
  memberships: {
    all: ["memberships"],
    current: ["memberships", "current"],
    history: (page: Page) => ["memberships", "history", page],
    credits: (filters: { subscriptionId?: string } & Page) => ["memberships", "credits", filters],
    refundQuote: (id: string) => ["memberships", "refund-quote", id],
  },
  payments: { all: ["payments"], list: (page: Page) => ["payments", "list", page] },
  redemptions: { all: ["redemptions"], list: (page: Page) => ["redemptions", "list", page] },
  notifications: {
    all: ["notifications"],
    list: (filters: { unread?: boolean } & Page) => ["notifications", "list", filters],
    unreadCount: ["notifications", "unread-count"],
    preferences: ["notifications", "preferences"],
  },
} as const;
