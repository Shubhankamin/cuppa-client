import type { BrowserContext, Request, Route } from "@playwright/test";
import type { User } from "../../../src/types/api";
import { FakeCustomer } from "./fake-customer";

export const PASSWORD = "correct-password";

export const customer: User = {
  id: "0190a7c4-0000-7000-8000-000000000001",
  email: "asha@example.test",
  emailVerifiedAt: "2026-12-01T00:00:00Z",
  phone: null,
  phoneVerifiedAt: null,
  status: "ACTIVE",
  createdAt: "2026-12-01T00:00:00Z",
  roles: ["CUSTOMER"],
  profile: { fullName: "Asha Rao", displayName: null, avatarUrl: null },
};

interface Refusal {
  status: number;
  code: string;
  message?: string;
  errors?: { field?: string; message: string }[];
}

/**
 * The Cuppa API for one browser: login here, everything else in FakeCustomer. It keeps the rule that matters most:
 * overlapping refreshes count as token reuse and end the session. The cookie itself is
 * simulated (`signedIn`); tests/e2e/live.spec.ts covers the real one.
 */
export class FakeApi {
  user: User = customer;
  signedIn = false;
  reuseDetected = false;
  readonly customer = new FakeCustomer();
  /** Answers these paths with a refusal instead. */
  readonly refusals = new Map<string, Refusal>();
  readonly calls: { path: string; body: unknown }[] = [];
  #refreshing = 0;
  #validTokens = new Set<string>();
  #issued = 0;

  static async install(context: BrowserContext, setup: Partial<Pick<FakeApi, "user" | "signedIn">> = {}) {
    const api = Object.assign(new FakeApi(), setup);
    if (api.signedIn) {
      await context.addInitScript(() => localStorage.setItem("cuppa.has-session", "1"));
    }
    await context.route("http://localhost:4000/api/v1/**", (route) => api.#handle(route));
    return api;
  }

  countOf(path: string) {
    return this.calls.filter((call) => call.path === path).length;
  }

  /** Every access token stops working, as after 15 minutes. */
  expireAccessTokens() {
    this.#validTokens.clear();
  }

  async #handle(route: Route) {
    const request = route.request();
    const cors = {
      "Access-Control-Allow-Origin": request.headers().origin ?? "http://localhost:3100",
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Headers": "content-type, authorization, idempotency-key",
      "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE",
    };
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });

    const path = new URL(request.url()).pathname.replace("/api/v1", "");
    this.calls.push({ path, body: request.postDataJSON() });
    const { status, body } = await this.#respond(request);
    // The page may have closed while a slow answer was on its way.
    await route.fulfill({ status, headers: cors, json: body }).catch(() => {});
  }

  async #respond(request: Request) {
    const { pathname, searchParams: query } = new URL(request.url());
    const path = pathname.replace("/api/v1", "");
    const body = request.postDataJSON() as Record<string, string> | null;
    const headers = request.headers();
    const ok = (data: unknown, status = 200) => ({ status, body: { success: true, message: "ok", data } });
    const refuse = ({ status, code, message = code, errors = [] }: Refusal) => ({
      status,
      body: { success: false, code, message, errors, requestId: "req-test" },
    });
    const unauthorized = refuse({ status: 401, code: "UNAUTHORIZED" });

    const refusal = this.refusals.get(path);
    if (refusal) return refuse(refusal);

    switch (path) {
      case "/auth/login":
        if (body?.password !== PASSWORD) return unauthorized;
        return ok({ user: this.user, ...this.#issue() });
      case "/auth/register":
        this.user = {
          ...customer,
          email: body?.email ?? "",
          emailVerifiedAt: null,
          profile: { fullName: body?.fullName ?? "", displayName: null, avatarUrl: null },
        };
        return ok({ user: this.user, ...this.#issue() }, 201);
      case "/auth/refresh": {
        if (this.#refreshing > 0) {
          this.reuseDetected = true;
          this.signedIn = false;
        }
        this.#refreshing += 1;
        await new Promise((resolve) => setTimeout(resolve, 80));
        this.#refreshing -= 1;
        return this.signedIn ? ok(this.#issue()) : unauthorized;
      }
      case "/auth/logout":
        this.signedIn = false;
        return ok(null);
      case "/auth/password/forgot":
        return ok(null, 202);
      case "/auth/password/reset":
        this.signedIn = false;
        return ok({ revokedSessions: 1 });
      case "/auth/email/verify":
        this.user = { ...this.user, emailVerifiedAt: "2026-12-28T10:00:00Z" };
        return ok({ email: this.user.email, emailVerifiedAt: this.user.emailVerifiedAt });
    }

    const isPublic = path === "/memberships/plans";
    if (!isPublic && !this.#validTokens.has(headers.authorization?.replace("Bearer ", "") ?? "")) return unauthorized;
    switch (path) {
      case "/auth/me":
        return ok({ user: this.user });
      case "/auth/logout-all":
        this.signedIn = false;
        return ok({ revokedSessions: 2 });
      case "/auth/change-password":
        return body?.currentPassword === PASSWORD ? ok({ revokedSessions: 1 }) : unauthorized;
      case "/auth/email/resend":
        return ok({ sentTo: this.user.email, expiresInSeconds: 86_400 }, 202);
      case "/users/me": {
        const update = request.method() === "PATCH" ? request.postDataJSON() : {};
        this.user = { ...this.user, profile: { ...this.user.profile!, ...update } };
        return ok({ ...this.user, profile: { dateOfBirth: null, ...this.user.profile } });
      }
      case "/users/me/phone":
        this.user = { ...this.user, phone: body?.phone ?? null, phoneVerifiedAt: null };
        return ok({ phone: this.user.phone, expiresInSeconds: 600, resendAfterSeconds: 60 }, 202);
      case "/users/me/phone/verify":
        if (body?.code !== "123456") {
          return refuse({ status: 400, code: "INVALID_CODE", errors: [{ field: "attemptsLeft", message: "4" }] });
        }
        this.user = { ...this.user, phoneVerifiedAt: "2026-12-28T10:00:00Z" };
        return ok({ phone: this.user.phone, phoneVerifiedAt: this.user.phoneVerifiedAt });
    }
    const answer = this.customer.respond({ method: request.method(), path, body, headers, query });
    if (answer?.refuse) return refuse({ status: answer.status ?? 400, ...answer.refuse });
    if (answer) return { status: answer.status ?? 200, body: { success: true, message: "ok", data: answer.data, meta: answer.meta } };
    return refuse({ status: 404, code: "NOT_FOUND" });
  }

  #issue() {
    this.signedIn = true;
    const accessToken = `test-access-token-${++this.#issued}`;
    this.#validTokens.add(accessToken);
    return { accessToken, tokenType: "Bearer", expiresIn: 900 };
  }
}
