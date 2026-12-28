import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiClient, RequestOptions } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { Session, type SessionPlatform } from "@/lib/auth/session";
import type { User } from "@/types/api";

const customer: User = {
  id: "user-1",
  email: "asha@example.test",
  emailVerifiedAt: null,
  phone: null,
  phoneVerifiedAt: null,
  status: "ACTIVE",
  createdAt: "2026-12-28T00:00:00Z",
  roles: ["CUSTOMER"],
  profile: { fullName: "Asha Rao", displayName: null, avatarUrl: null },
};

const refuse = (code: string, status: number) => new ApiError({ code, message: code, status });

/** The API's session rules: single-use refresh tokens, and reuse revokes the login. */
class FakeApi {
  cookie: number | null = null;
  user: User = customer;
  latest = 0;
  validAccess = new Set<string>();
  refreshes = 0;
  reused = false;
  failRefresh: ApiError | null = null;
  calls: { path: string; authorization: string | undefined }[] = [];

  #issue() {
    this.cookie = ++this.latest;
    const accessToken = `access-${this.latest}`;
    this.validAccess.add(accessToken);
    return { accessToken, tokenType: "Bearer", expiresIn: 900 };
  }

  request = async (path: string, options: RequestOptions = {}) => {
    const authorization = options.headers?.Authorization;
    this.calls.push({ path, authorization });
    // The browser attaches the cookie when the request is sent, not when it is answered.
    const presented = this.cookie;
    await new Promise((resolve) => setTimeout(resolve, 5));
    const ok = (data: unknown) => ({ data, meta: undefined, status: 200 });

    if (path === "/auth/login" || path === "/auth/register") return ok({ user: this.user, ...this.#issue() });
    if (path === "/auth/logout") {
      this.cookie = null;
      return ok(null);
    }
    if (path === "/auth/refresh") {
      this.refreshes += 1;
      if (this.failRefresh) throw this.failRefresh;
      if (presented === null) throw refuse("UNAUTHORIZED", 401);
      if (presented !== this.latest) {
        this.reused = true;
        this.cookie = null;
        throw refuse("UNAUTHORIZED", 401);
      }
      return ok(this.#issue());
    }
    if (!this.validAccess.has(authorization?.replace("Bearer ", "") ?? "")) throw refuse("UNAUTHORIZED", 401);
    if (path === "/auth/me") return ok({ user: this.user });
    if (path === "/auth/change-password") throw refuse("UNAUTHORIZED", 401);
    return ok(path);
  };
}

/** Tabs of one browser: a shared lock, channel and hint. */
function createBrowser(api: FakeApi) {
  let queue: Promise<unknown> = Promise.resolve();
  let hinted = false;
  const receivers = new Set<(message: unknown) => void>();
  return {
    isHinted: () => hinted,
    openTab() {
      const platform: SessionPlatform = {
        exclusive: (task) => {
          const run = queue.then(task);
          queue = run.catch(() => {});
          return run;
        },
        guardRefresh: (task) => task(),
        openChannel: (onMessage) => {
          receivers.add(onMessage);
          return {
            post: (message) => receivers.forEach((receive) => receive !== onMessage && receive(message)),
            close: () => receivers.delete(onMessage),
          };
        },
        hint: { get: () => hinted, set: (value) => void (hinted = value) },
      };
      const tab = new Session(api as unknown as ApiClient, platform);
      tab.connect();
      return tab;
    },
  };
}

let api: FakeApi;
let browser: ReturnType<typeof createBrowser>;
const credentials = { email: "asha@example.test", password: "password-123" };

beforeEach(() => {
  api = new FakeApi();
  browser = createBrowser(api);
});
afterEach(() => vi.useRealTimers());

describe("restoring", () => {
  it("does not spend a refresh on a guest visiting a public page", async () => {
    const tab = browser.openTab();
    await tab.restore({ onlyIfHinted: true });
    expect(api.refreshes).toBe(0);
    expect(tab.getState().status).toBe("unchecked");
  });

  it("always asks on a signed-in page", async () => {
    const tab = browser.openTab();
    await tab.restore();
    expect(api.refreshes).toBe(1);
    expect(tab.getState().status).toBe("signed-out");
  });

  it("restores the session after a reload", async () => {
    await browser.openTab().login(credentials);
    const reloaded = browser.openTab();
    await reloaded.restore({ onlyIfHinted: true });
    expect(reloaded.getState()).toMatchObject({ status: "signed-in", user: { id: "user-1" } });
  });

  it("asks once when started twice, as React Strict Mode does", async () => {
    await browser.openTab().login(credentials);
    const tab = browser.openTab();
    await Promise.all([tab.restore(), tab.restore()]);
    expect(api.refreshes).toBe(1);
  });

  it.each([
    ["rate limited", refuse("RATE_LIMITED", 429)],
    ["offline", refuse("NETWORK_ERROR", 0)],
    ["a server fault", refuse("INTERNAL_ERROR", 500)],
  ])("does not call the customer signed out when %s, and can try again", async (_name, error) => {
    await browser.openTab().login(credentials);
    api.failRefresh = error;
    const tab = browser.openTab();
    await tab.restore();
    expect(tab.getState()).toMatchObject({ status: "error", error });
    expect(browser.isHinted()).toBe(true);
    api.failRefresh = null;
    await tab.restore();
    expect(tab.getState().status).toBe("signed-in");
  });
});

describe("refreshing", () => {
  it("shares one refresh between parallel requests", async () => {
    const tab = browser.openTab();
    await tab.login(credentials);
    api.validAccess.clear();
    const results = await Promise.all([tab.request("/a"), tab.request("/b"), tab.request("/c")]);
    expect(results.map((result) => result.data)).toEqual(["/a", "/b", "/c"]);
    expect(api.refreshes).toBe(1);
  });

  it("shares one refresh between tabs", async () => {
    const tabs = [browser.openTab(), browser.openTab(), browser.openTab()];
    await tabs[0]!.login(credentials);
    api.validAccess.clear();
    await Promise.all(tabs.map((tab) => tab.request("/a")));
    expect(api.refreshes).toBe(1);
    expect(api.reused).toBe(false);
  });

  it("refreshes before a token that is about to expire", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const tab = browser.openTab();
    await tab.login(credentials);
    vi.setSystemTime(Date.now() + 875_000);
    await tab.request("/a");
    expect(api.refreshes).toBe(1);
    expect(api.calls.at(-1)).toEqual({ path: "/a", authorization: "Bearer access-2" });
  });

  it("retries once only", async () => {
    const tab = browser.openTab();
    await tab.login(credentials);
    await expect(tab.request("/auth/change-password")).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(api.calls.filter((call) => call.path === "/auth/change-password")).toHaveLength(2);
  });

  it("leaves a 401 alone when it does not mean an expired token", async () => {
    const tab = browser.openTab();
    await tab.login(credentials);
    await expect(tab.request("/auth/change-password", { retryUnauthorized: false })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    expect(api.refreshes).toBe(0);
    expect(tab.getState().status).toBe("signed-in");
  });

  it("signs out when the session has ended", async () => {
    const tab = browser.openTab();
    await tab.login(credentials);
    api.validAccess.clear();
    api.cookie = null;
    await expect(tab.request("/a")).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(tab.getState().status).toBe("signed-out");
    expect(browser.isHinted()).toBe(false);
  });

  it("keeps the customer signed in when a refresh fails for another reason", async () => {
    const tab = browser.openTab();
    await tab.login(credentials);
    api.validAccess.clear();
    api.failRefresh = refuse("RATE_LIMITED", 429);
    await expect(tab.request("/a")).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect(tab.getState().status).toBe("signed-in");
  });

  it("never repeats a request as a different person", async () => {
    const tab = browser.openTab();
    await tab.login(credentials);
    // An admin signs in to another Cuppa app, which replaces the shared cookie.
    api.validAccess.clear();
    api.user = { ...customer, id: "admin-1", roles: ["SUPER_ADMIN"] };
    await expect(tab.request("/purchase")).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(api.calls.filter((call) => call.path === "/purchase")).toHaveLength(1);
    expect(tab.getState()).toMatchObject({ status: "wrong-role", user: { id: "admin-1" } });
  });
});

describe("signing in and out", () => {
  it("does not treat a café or admin account as a customer", async () => {
    api.user = { ...customer, roles: ["MERCHANT_OWNER"] };
    const tab = browser.openTab();
    await tab.login(credentials);
    expect(tab.getState().status).toBe("wrong-role");
  });

  it("signs every tab in and out together", async () => {
    const [first, second] = [browser.openTab(), browser.openTab()];
    await first.login(credentials);
    expect(second.getState().status).toBe("signed-in");
    await second.logout();
    expect(first.getState().status).toBe("signed-out");
    await expect(first.request("/a")).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("stays signed in when signing out fails, because the cookie is still valid", async () => {
    const tab = browser.openTab();
    await tab.login(credentials);
    vi.spyOn(api, "request").mockRejectedValueOnce(refuse("NETWORK_ERROR", 0));
    await expect(tab.logout()).rejects.toMatchObject({ code: "NETWORK_ERROR" });
    expect(tab.getState().status).toBe("signed-in");
  });

  it("does not let a refresh in one tab overlap a login in another", async () => {
    const [first, second] = [browser.openTab(), browser.openTab()];
    await first.login(credentials);
    api.validAccess.clear();
    await Promise.all([first.request("/a"), second.login(credentials)]);
    expect(api.reused).toBe(false);
  });

  it("picks up a change to the user, in every tab", async () => {
    const [first, second] = [browser.openTab(), browser.openTab()];
    await first.login(credentials);
    api.user = { ...customer, emailVerifiedAt: "2026-12-28T10:00:00Z" };
    await first.reloadUser();
    expect(second.getState().user?.emailVerifiedAt).toBe("2026-12-28T10:00:00Z");
  });
});
