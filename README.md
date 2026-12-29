# cuppa-client

The customer web app for **Cuppa**, a coffee membership for independent cafés in Bengaluru.
Customers find cafés, buy a membership and redeem drinks with a QR code.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui ·
TanStack Query · Zod · Vitest · Playwright.

- [docs/api-contract.md](docs/api-contract.md): the backend endpoints, types and known gaps
- [docs/backend-change-request-places.md](docs/backend-change-request-places.md): what Google ratings need from the backend
- [docs/implementation-plan.md](docs/implementation-plan.md): pages, flows, architecture and phases

## Getting started

Needs Node.js 22.12 or later, and `cuppa-backend` running on port 4000 for anything that loads data.

```bash
npm install
cp .env.example .env.local
npm run dev                 # http://localhost:3000
```

Use `localhost`, not `127.0.0.1`: the backend allows only that origin, and the sign-in cookie
depends on it. Port 3000 is fixed for the same reason, and because emailed links point to it.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` · `npm start` | Production build, and serve it |
| `npm run lint` · `npm run typecheck` | ESLint, TypeScript |
| `npm test` · `npm run test:watch` | Unit tests |
| `npm run test:e2e` | Browser tests at phone, tablet and desktop widths. Run `npm run build:test` first, which always uses the local API; the first time also `npx playwright install chromium` |

## Tests against the real backend

`tests/e2e/live.spec.ts` is skipped unless `E2E_LIVE_API_LOG` is set. It creates accounts, so use only a
disposable database: set up `cuppa-backend/docs/demo-data.md`, then start that API with
`ENV_FILE=.env.local`, `CORS_ORIGINS` including `http://localhost:3100`, a high `AUTH_RATE_LIMIT_MAX`
(each run makes many login requests), `DATABASE_POOL_MAX=2` (Prisma's local database runs one query at a time, and
more connections make requests fail with `P2028`), and its output saved to a file:

```bash
npm run build:test
E2E_LIVE_API_LOG=/path/to/api.log npm run test:e2e -- live
```

One test has café staff scan a real code. It also needs `E2E_LIVE_PASSWORD`, the password of the demo accounts
(`DEMO_PASSWORD` in the backend), and is skipped without it.

The log is where the backend writes emails in development, including confirmation and reset links.

## Installable app

The site can be installed on phones and computers (`src/app/manifest.ts`). `public/sw.js` only shows
`public/offline.html` when there is no connection; it never caches API data. It runs in production builds only,
so try it with `npm run build && npm start`. Installing needs HTTPS, except on `localhost`.

The icons are temporary, like the wordmark: `public/icons/*`, `src/app/apple-icon.png` and `src/app/icon.svg`.

## Deploying

- Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL` **when building**: they are built into the pages, the
  sitemap and the content security policy. Without them the build points to `localhost`.
- The API's `CORS_ORIGINS` must include the site's address.
- Serve both over HTTPS on the same domain, such as `cuppa.example` and `api.cuppa.example`. The sign-in cookie is
  `SameSite=Strict`, so it is not sent between unrelated domains.
- What is left before launch: [docs/implementation-plan.md](docs/implementation-plan.md), "Before launch".

## Branches

`master` ← `dev` ← one branch per phase, merged into `dev` when the phase is done.
