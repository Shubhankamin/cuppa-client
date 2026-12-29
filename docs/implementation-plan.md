# Implementation plan

How `cuppa-client` is built. The API it uses is in [api-contract.md](api-contract.md).

## 1. Pages and endpoints

| Route | Rendering | Endpoints |
| --- | --- | --- |
| `/` | Server, cached | `GET /merchants/cafes`, `GET /memberships/plans` |
| `/cafes` | Server, then client search | `GET /merchants/cafes` |
| `/cafes/[slug]` | Server, cached | `GET /merchants/cafes/:slug` |
| `/plans` | Server, cached | `GET /memberships/plans` |
| `/how-it-works`, `/about`, `/faq`, `/refund-policy` | Static | – |
| `/login` | Client | `POST /auth/login` |
| `/register` | Client | `POST /auth/register` |
| `/forgot-password` | Client | `POST /auth/password/forgot` |
| `/reset-password?token=` | Client | `POST /auth/password/reset` |
| `/verify-email?token=` | Client | `POST /auth/email/verify`, `/auth/email/resend` |
| `/home` | Client, signed in | `GET /memberships/me`, `/redemptions/me`, `/payments/me`, `/notifications/unread-count` |
| `/membership` | Client, signed in | `GET /memberships/me`, `/memberships/me/history`, `/memberships/me/credit-transactions` |
| `/membership/[id]/refund` | Client, signed in | `GET /memberships/:id/refund-quote`, `POST /memberships/:id/refund-request` |
| `/checkout/[planId]` | Client, signed in | `GET /memberships/plans`, `/memberships/me`, `/payments/me`; `POST /memberships/purchase`, `/payments/mock/checkout`, `/payments/verify` |
| `/redeem` | Client, signed in | `GET /memberships/me`; `POST /redemptions/tokens`, `GET /redemptions/tokens/:id`, `DELETE /redemptions/tokens/active` |
| `/history` | Client, signed in | `GET /redemptions/me` |
| `/payments` | Client, signed in | `GET /payments/me` |
| `/notifications` | Client, signed in | `GET /notifications`, `/notifications/unread-count`; `POST /notifications/:id/read`, `/notifications/read-all` |
| `/account` | Client, signed in | `GET`/`PATCH /users/me`, `POST /users/me/phone`, `/users/me/phone/verify`, `/auth/email/resend` |
| `/account/security` | Client, signed in | `POST /auth/change-password`, `/auth/logout`, `/auth/logout-all` |
| `/account/notifications` | Client, signed in | `GET`/`PUT /notifications/preferences` |

Mobile navigation when signed in: Home `/home`, Explore `/cafes`, Membership `/membership`,
Account `/account`, with Redeem as the prominent centre action when
`active.credit.remainingCredits > 0`. `/verify-email` and `/reset-password` are fixed by the
backend's emails and cannot be renamed.

## 2. Authentication

- The access token lives in a module variable. It is never written to storage, a cookie, a
  URL or a log.
- **Start-up:** `POST /auth/refresh`, then `GET /auth/me`, then require `CUSTOMER` in `roles`. Anyone
  else sees "This account isn't a customer account" with a sign-out button.
- **Guests on public pages:** refresh is skipped when this browser has never signed in, because it
  spends the login rate limit (contract §4.1). The marker is a plain yes/no flag in
  `localStorage`, never a token. Signed-in pages always refresh.
- **One refresh at a time:** parallel requests share one promise. Tabs share a Web Lock
  (`navigator.locks`); the tab that wins sends the new access token to the others over a
  `BroadcastChannel`, and a waiting tab uses it instead of refreshing again.
- **On 401:** refresh once, retry once, then go to `/login?next=…` (`next` must be a path on this
  site). Not applied to login, refresh or change-password.
- **On 429 or a network failure during refresh:** keep the session state unknown and offer a
  retry. Only a 401 or 403 from refresh means signed out.
- **Sign-out** clears the token and the query cache, and tells the other tabs.
- Link tokens are removed from the address bar as soon as they are read.
- Route protection is client-side: the Next.js server cannot see the API's cookie. The API is
  what enforces access.

## 3. Buying a membership

```
plan → review → pay → verify → result
```

1. **Before anything is created:** the email must be verified, and there must be no `scheduled`
   membership. An `active` one is fine: say that the new one will be queued.
2. **Continue** creates a UUID and calls `POST /memberships/purchase`. The key is kept for this
   attempt, so a double click, a retry or a reload returns the same order.
3. **Review** shows plan, price, credits, validity, the redemption rules and the exact
   `refundPolicy.terms`. The customer must tick that they have read them.
4. **Pay** goes through `PaymentGateway.openCheckout(checkout): Promise<CheckoutResult>`. The
   mock adapter calls `/payments/mock/checkout`; Razorpay or Cashfree become other adapters,
   picked by `checkout.provider`.
5. **Verify** with `POST /payments/verify`. Only its answer decides what is shown:

| Outcome | Screen |
| --- | --- |
| `activated` | Membership is active, with credits and end date from the API |
| `scheduled` | Queued, starts on `subscription.startsAt` |
| `auto_refunded` | Nothing bought; full refund started |
| `already_paid` | Load the current membership and show it |
| `failed` | Not paid; pay again on the same order |
| `pending` | "Confirming your payment": poll `/memberships/me` and `/payments/me` every 4 s for 2 minutes, then explain that it will finish on its own and link to payments |

A new key is made only for a new attempt: a different plan, or after a finished purchase.
The key is an identifier, not a credential, so it may sit in `sessionStorage` to survive a reload.

**Membership states:** `PENDING_PAYMENT` → `ACTIVE` or `SCHEDULED` → `EXPIRED`, with
`PAYMENT_FAILED`, `CANCELLED` (unpaid for 24 hours, or auto-refunded) and `REFUNDED` as other ends.

**Refund:** quote → reason → `REQUESTED` → `REJECTED` (with `reviewNote`), or
`PENDING` → `PROCESSED`. `FAILED` is shown as "still being processed", since an admin retries it.
The quoted amount is labelled an estimate until approval.

## 4. QR code

```
idle → issuing → showing ─ CONSUMED → success
         │          ├───── EXPIRED  → offer a new code
         │          └───── REVOKED  → "replaced on another screen", offer a new code
         └─ refused (no membership, no credits, daily limit)
```

- Issuing is a mutation guarded against running twice. There is no automatic re-issue: a new
  code is always a tap, so two open screens cannot keep revoking each other.
- The token is held in component state only: not in the query cache, storage, logs, URLs or
  analytics. It is cleared on every exit from "showing".
- Poll `GET /redemptions/tokens/:id` every 3 s. The next poll is scheduled only after the last
  one answers, so polls never overlap. It pauses while the page is hidden and checks at once
  when it returns.
- The countdown is display only and uses `ttlSeconds` from when the response arrived, so a wrong phone
  clock does not matter. At zero the code is hidden and one last poll decides between
  `CONSUMED` and `EXPIRED`.
- Polling stops on any final status, on unmount and on navigation. Cancelling
  (`DELETE /redemptions/tokens/active`) is a button, not automatic on leaving: it cancels whichever
  code is current, which may belong to another tab or be under the scanner.
- After success, reload memberships, redemptions, credit history and notifications.

## 5. Architecture

- **Next.js 16.5** with Cache Components and Partial Prefetching, as the project is already set up.
  Public data uses `'use cache'` with `cacheLife` matching the API (60 s, 300 s for categories).
  Reads of `params` or `searchParams` sit inside `<Suspense>`.
- Server caching also matters for limits: every server-side request comes from one IP and shares
  the API's 120 requests a minute.
- **An unreachable API must not break the build or a page:** catalogue sections show an error state.
- **Signed-in data** is fetched in the browser with TanStack Query. Query keys live in one file.
- **Runtime checks:** Zod validates forms and environment variables. API responses are typed, not
  re-validated.
- `src/lib/api` has no React or Next.js imports, so the later mobile app can reuse it.

```
src/
  app/
    (marketing)/  (auth)/  (customer)/
    layout.tsx  globals.css  sitemap.ts  robots.ts
  components/
    ui/  navigation/  forms/  marketing/  cafes/  membership/
    dashboard/  redemption/  history/  notifications/  account/
  hooks/
  lib/
    api/         client, errors, one file per API area
    auth/        token store, refresh coordination, session provider
    payments/    gateway interface and mock adapter
    query/       query client and keys
    formatters/  money, dates
    utils/
  types/         API types from api-contract.md
  schemas/       form schemas
  config/        env, site, business-rule copy
tests/
  unit/  e2e/
```

Folders are created when they get their first file.

## 6. Branches

`master` ← `dev` ← one branch per phase. The repository has `master`, not `main`.

| Phase | Branch |
| --- | --- |
| 1 Foundation | `phase-1-foundation` |
| 2 Authentication | `phase-2-authentication` |
| 3 Public experience | `phase-3-public-experience` |
| 4 Membership purchase | `phase-4-membership-purchase` |
| 5 Dashboard | `phase-5-customer-dashboard` |
| 6 QR redemption | `phase-6-qr-redemption` |
| 7 Account and support | `phase-7-account-support` |
| 8 Hardening | `phase-8-production-hardening` |

Each branch is cut from `dev` once the phase before it has been merged, so it starts with that work.

## 7. Phase 1: foundation

**Done 2026-12-28.** Navigation already links to pages that arrive in Phases 3, 5 and 7; until then
they show the not-found page. `/home` is a placeholder.

No screens that need the API. One commit per row, with lint, typecheck and tests run first.

| # | Work | Files |
| --- | --- | --- |
| 1 | Contract and plan | `docs/*` |
| 2 | Test tools: Vitest 5, Testing Library, jsdom 27 (31 needs a newer Node than the installed 22.18), Playwright; `typecheck` and `test` scripts | `package.json`, `vitest.config.mts`, `playwright.config.ts` |
| 3 | Environment and site config | `.env.example`, `.gitignore` (allow the example), `src/config/*` |
| 4 | Design tokens and fonts: Cuppa palette, Manrope and Inter, light theme only | `globals.css`, `app/layout.tsx` |
| 5 | shadcn/ui set to the tokens; button, input, label, card, badge, dialog, skeleton, toast | `components.json`, `src/components/ui/*` |
| 6 | Money and date formatters, with tests | `src/lib/formatters/*` |
| 7 | API types, error class and client, with tests: envelope, errors, timeouts, network failure | `src/types/*`, `src/lib/api/*` |
| 8 | Query client, providers and keys | `src/lib/query/*`, `src/app/providers.tsx` |
| 9 | Shared empty, error, loading and pagination components | `src/components/*` |
| 10 | Layouts: public header and footer; signed-in header and mobile bottom navigation | `src/components/navigation/*`, route-group layouts |
| 11 | Replace the starter page and assets with a placeholder home page; not-found and error pages | `src/app/*`, `public/*` |
| 12 | Browser smoke test at phone, tablet and desktop widths | `tests/e2e/*` |

**Done when** lint, typecheck, unit tests, build and the smoke test pass, and `dev` has the merge.

**Contrast:** Caramel `#C18B5A` on Cream or White is too light for body text (2.6:1 and 2.9:1; body text needs 4.5:1), so it is
used for accents and large shapes; text uses Espresso or Coffee.

**Dependencies added:** `@tanstack/react-query`, `zod`, `lucide-react`, and what shadcn/ui needs. React Hook
Form arrives in Phase 2 and a QR renderer in Phase 6. Recharts is left out: no screen needs a chart.

## 8. Phase 2: authentication

**Done 2026-12-28.** Registration, login, logout (here and everywhere), refresh, email confirmation, password
reset and password change. `/account` has the basics; Phase 7 adds profile, phone and notifications.

| Piece | File |
| --- | --- |
| Session: token, refresh, tabs, signed-in requests | `src/lib/auth/session.ts` |
| Page guards | `src/components/auth/require-customer.tsx`, `guest-only.tsx` |
| Confirm-email notice | `src/components/auth/verify-email-notice.tsx` |
| Form errors from the API | `src/lib/api/form-errors.ts` |

Later phases call `session.request(path, options)` for anything that needs a signed-in customer.
Next.js keeps recent pages alive when hidden, so forms with secrets use `useClearOnHide`, and logging
out loads a fresh page.

## 9. Phase 3: public experience

**Done 2026-12-28.** Homepage, cafés (search, area, pages), café page, plans, how it works, about, FAQ and
refund policy.

- `src/lib/catalogue.ts` loads public data on the server, cached for 60 s. It returns failures instead of
  throwing, and barely caches them, so a page shows a retry and recovers by itself. A build works without the API.
- Search and area live in the address. Searching runs in the browser.
- Photos are temporary: `src/assets/photos/README.md` lists sources and how to replace them.
- An unknown café shows a not-found page but answers 200, because the page starts streaming before the API
  replies. Next.js adds `noindex` to it.

## 10. Phase 4: membership purchase

**Done 2026-12-28.** `/checkout/[planId]`: plan, review with the exact refund terms, payment, and every outcome.

| Piece | File |
| --- | --- |
| Steps and rules of a purchase | `src/components/checkout/use-purchase.ts` |
| Provider interface, and where to add Razorpay or Cashfree | `src/lib/payments/gateway.ts` |
| Development gateway and its window | `src/lib/payments/mock.ts`, `mock-checkout-dialog.tsx` |
| Key and unverified payment of each attempt | `src/lib/payments/attempts.ts` |
| Every signed-in API call | `src/lib/api/customer.ts` |

- What the provider returned is kept in the tab until the API has verified it. If verifying fails, or the page
  closes in between, checkout comes back to "Check payment" and does not offer to pay again.
- A repeated key can return an order that is `PENDING` (wait, do not charge) or `CANCELLED` (start a new one).
- Pending polls `/payments/me` only: it holds both the payment and the membership status.
- `pending` and `auto_refunded` are tested with a fake API; the rest also against the real backend.

## 11. Phase 5: dashboard

**Done 2026-12-28.** `/home` and `/membership`. Balances, dates and statuses come from the API as they are.

- `src/hooks/use-memberships.ts` holds the current membership for every page, and decides whether navigation
  offers Redeem (an active membership with credits).
- `src/components/paged-list.tsx` is the list to use for anything the API pages through.
- **Fixed on the way:** reloading while a refresh was in flight logged the customer out (contract, gap 2). The
  refresh now outlives its page (`keepalive`), and the next page waits up to 2 s for one that was cut off
  (`src/lib/auth/browser-platform.ts`). A network slower than that can still lose the session, so the
  backend change is still worth making.

## 12. Phase 6: QR redemption

**Done 2026-12-28.** `/redeem`, following section 4. The state machine is
`src/components/redemption/use-redemption.ts`; `qrcode.react` draws the code (no dependencies, loaded only here).

- The QR holds the token alone, which is what `cuppa-admin` reads.
- The token exists only in the "showing" state, so any other state drops it. Next.js keeps hidden pages alive,
  so leaving resets the state instead of relying on unmounting.
- Tested live: issuing, replacing and cancelling. A scan by café staff is tested with a fake API; the live
  version runs when `E2E_LIVE_PASSWORD` is set (README).

## 13. Phase 7: account and support

**Done 2026-12-28.** `/history`, `/payments`, `/membership/[id]/refund`, `/notifications`, `/account` and
`/account/notifications`, plus the unread count in the header.

- Details open inside the list row (`src/components/expandable-row.tsx`): the API has no by-id endpoints.
- A refund shows the API's quote as an estimate, and the reply or progress afterwards. A `FAILED` refund reads
  "still being processed", because an admin retries it.
- Opening a notification marks it read, in place, so it does not vanish from "Unread" while being read.
- No avatar: the API accepts only an address, not an upload.
- Tested live except the admin's side: approving or rejecting a refund.

## 14. Phase 8: hardening

**Done 2026-12-28.**

- **Outages:** public pages keep their last good data for up to an hour while the API is down
  (`src/lib/catalogue.ts`). Tested by stopping the API under a running site. The memory is per server
  process, so one that starts during an outage shows a retry instead.
- **Headers:** content security policy and others in `next.config.ts`. Inline scripts stay allowed, because a
  nonce would turn off prerendering. A real payment provider's addresses must be added there.
- **Search:** sitemap, robots, canonical links, a share image, and structured data for cafés and questions.
- **Accessibility:** automated WCAG 2.2 AA checks pass on every page at three sizes. No one has yet tried it
  with a screen reader.
- **Speed:** on a simulated slow phone (1.6 Mbit/s, CPU slowed four times) the main content of public pages
  shows in about 1 s, with no layout shift and about 280 KB of scripts.

### Before launch

1. **Payments:** write the Razorpay or Cashfree adapter (`src/lib/payments/gateway.ts`), on both sides.
2. **Backend:** a separate limit for `/auth/refresh` (contract, gap 1): on café Wi-Fi, customers share the
   login limit of 20 per 15 minutes. A short grace period for a repeated refresh (gap 2) comes next.
3. **Photos:** replace the temporary ones (`src/assets/photos/README.md`).
4. **Copy:** have the refund policy and FAQ approved. There are no privacy or terms-of-service pages yet.
5. **Branch coordinates:** staging has none, so no café there shows a distance
   ([change request](backend-change-request-places.md), 1).
6. **Live checks still to do:** a code scanned by café staff (`E2E_LIVE_PASSWORD`), and a refund approved
   and rejected by an admin.

## 15. Nearby cafés

**Location done 2026-12-29. Google ratings are waiting for the backend** ([change request](backend-change-request-places.md)).

| Piece | File |
| --- | --- |
| Asking for the position, and every way it can fail | `src/hooks/use-current-location.ts` |
| Distance, radius and sorting | `src/lib/nearby.ts` |
| The nearby list | `src/components/cafes/nearby-cafes.tsx` |

- The browser asks for permission only when "Use my location" is pressed. The position stays in the page's memory:
  it is not stored, logged, put in the address or sent to any server. A reload forgets it.
- The API decides which cafés take part. Each is measured to its closest `ACTIVE` branch, in a straight line.
- Cafés with an open branch without coordinates are listed under "Distance unknown".
- Choosing an area is the manual alternative. It filters by locality and shows no distances, because the API gives no
  position for an area.
- `Permissions-Policy` in `next.config.ts` must keep `geolocation=(self)`, or browsers block the request.
