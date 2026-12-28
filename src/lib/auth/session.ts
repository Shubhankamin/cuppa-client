import type { ApiClient, ApiResponse, RequestOptions } from "@/lib/api/client";
import { ApiError, isApiError } from "@/lib/api/errors";
import type { AccessToken, AuthSession, User } from "@/types/api";

/**
 * - unchecked: nobody has asked the API yet. Public pages show it as a guest.
 * - signed-out: the API said there is no session.
 * - wrong-role: signed in, but not as a customer (the web apps share one refresh cookie).
 * - error: we could not find out, e.g. offline or rate limited. Not the same as signed out.
 */
export type SessionState =
  | { status: "unchecked" | "loading" | "signed-out"; user: null; error: null }
  | { status: "signed-in" | "wrong-role"; user: User; error: null }
  | { status: "error"; user: null; error: unknown };

export const INITIAL_SESSION: SessionState = { status: "unchecked", user: null, error: null };

interface Token {
  value: string;
  expiresAt: number;
}

type Message = { type: "session"; token: Token; user: User } | { type: "signed-out" };

/** The browser features the session needs, passed in so tests can supply their own. */
export interface SessionPlatform {
  /** Runs `task` while no other tab of this site is inside the same lock. */
  exclusive<T>(task: () => Promise<T>): Promise<T>;
  /** Runs a refresh, first waiting out one that was cut off when its page closed. */
  guardRefresh<T>(task: () => Promise<T>): Promise<T>;
  openChannel(onMessage: (message: unknown) => void): { post(message: unknown): void; close(): void };
  /** Remembers only whether this browser has a session, never anything about it. */
  hint: { get(): boolean; set(value: boolean): void };
}

export interface AuthRequestOptions extends RequestOptions {
  /**
   * Refresh and retry once after a 401. Turn off where a 401 means something else:
   * /auth/change-password answers 401 for a wrong current password.
   */
  retryUnauthorized?: boolean;
}

/** Refresh this long before the token expires, so requests do not race its expiry. */
const EXPIRY_MARGIN_MS = 30_000;

/**
 * The signed-in session of this tab.
 *
 * The access token lives in a private field: not in storage, the DOM or React state.
 * Refresh tokens are single use, and presenting a used one signs the customer out
 * everywhere, so every call that changes the cookie runs in a lock shared by all tabs,
 * and parallel callers in one tab share one refresh.
 */
export class Session {
  #token: Token | null = null;
  #state: SessionState = INITIAL_SESSION;
  #refreshing: Promise<void> | null = null;
  #channel: ReturnType<SessionPlatform["openChannel"]> | null = null;
  readonly #listeners = new Set<() => void>();
  readonly #api: ApiClient;
  readonly #platform: SessionPlatform;

  constructor(api: ApiClient, platform: SessionPlatform) {
    this.#api = api;
    this.#platform = platform;
  }

  getState = (): SessionState => this.#state;

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  /** Starts listening to other tabs. Returns the function that stops it. */
  connect(): () => void {
    const channel = this.#platform.openChannel((message) => this.#receive(message as Message));
    this.#channel = channel;
    return () => {
      channel.close();
      if (this.#channel === channel) this.#channel = null;
    };
  }

  /**
   * Finds out who is signed in. Refreshing counts towards the API's strict login limit,
   * shared by everyone on the same network, so with `onlyIfHinted` (public pages) it is
   * skipped for browsers that have no session.
   */
  async restore({ onlyIfHinted = false } = {}): Promise<void> {
    const { status } = this.#state;
    if (status !== "unchecked" && status !== "error") return;
    if (onlyIfHinted && !this.#platform.hint.get()) return;
    this.#setState({ status: "loading", user: null, error: null });
    try {
      await this.#refresh();
    } catch {
      // #refresh has already recorded the outcome in the state.
    }
  }

  async login(input: { email: string; password: string }): Promise<void> {
    await this.#open("/auth/login", input);
  }

  async register(input: { email: string; password: string; fullName: string }): Promise<void> {
    await this.#open("/auth/register", input);
  }

  /** Throws if the API cannot be reached: the cookie would still be valid, so the customer is not signed out. */
  async logout(): Promise<void> {
    await this.#platform.exclusive(() => this.#api.request("/auth/logout", { method: "POST" }));
    this.#end();
  }

  async logoutAll(): Promise<void> {
    await this.request("/auth/logout-all", { method: "POST" });
    this.#end();
  }

  /** Call after something ended every session on the server, such as a password reset. */
  discard(): void {
    this.#end();
  }

  /** Loads the user again, e.g. after the email was confirmed on another device. */
  async reloadUser(): Promise<void> {
    const { data } = await this.request<{ user: User }>("/auth/me");
    if (this.#token) this.#adopt(this.#token, data.user);
  }

  /** An API call as the signed-in customer. */
  async request<T>(path: `/${string}`, options: AuthRequestOptions = {}): Promise<ApiResponse<T>> {
    const { retryUnauthorized = true, ...rest } = options;
    if (!this.#token || this.#token.expiresAt - EXPIRY_MARGIN_MS <= Date.now()) await this.#refresh();

    const token = this.#token;
    const userId = this.#state.user?.id;
    if (!token) throw signedOut();
    try {
      return await this.#send<T>(path, rest, token);
    } catch (error) {
      if (!retryUnauthorized || !isApiError(error, "UNAUTHORIZED")) throw error;
      // Another request may have replaced the token while this one was in flight.
      if (this.#token === token) await this.#refresh();
      // Never repeat one person's request as someone else.
      if (!this.#token || this.#state.user?.id !== userId) throw error;
      return this.#send<T>(path, rest, this.#token);
    }
  }

  #send<T>(path: `/${string}`, options: RequestOptions, token: Token) {
    return this.#api.request<T>(path, {
      ...options,
      headers: { ...options.headers, Authorization: `Bearer ${token.value}` },
    });
  }

  #refresh(): Promise<void> {
    this.#refreshing ??= this.#refreshInLock().finally(() => {
      this.#refreshing = null;
    });
    return this.#refreshing;
  }

  async #refreshInLock(): Promise<void> {
    const before = this.#token;
    try {
      await this.#platform.exclusive(async () => {
        // While this tab waited for the lock, another may have refreshed and shared the result.
        if (this.#token && this.#token !== before) return;
        // The reply carries the next cookie. If it were lost with a closed page, the old cookie
        // would count as reuse and log the customer out everywhere.
        const { data } = await this.#platform.guardRefresh(() =>
          this.#api.request<AccessToken>("/auth/refresh", { method: "POST", keepalive: true }),
        );
        const token = toToken(data);
        // Asking who this is every time keeps roles and email status current, and notices when
        // signing in to another Cuppa app in this browser replaced the shared cookie.
        const me = await this.#send<{ user: User }>("/auth/me", {}, token);
        this.#adopt(token, me.data.user);
      });
    } catch (error) {
      if (isApiError(error, "UNAUTHORIZED") || isApiError(error, "FORBIDDEN")) {
        this.#end();
      } else if (this.#state.status === "loading") {
        this.#setState({ status: "error", user: null, error });
      }
      throw error;
    }
  }

  async #open(path: "/auth/login" | "/auth/register", input: object): Promise<void> {
    await this.#platform.exclusive(async () => {
      const { data } = await this.#api.request<AuthSession>(path, {
        method: "POST",
        body: { ...input, client: "web" },
      });
      this.#adopt(toToken(data), data.user);
    });
  }

  #adopt(token: Token, user: User): void {
    this.#apply(token, user);
    this.#platform.hint.set(true);
    this.#channel?.post({ type: "session", token, user } satisfies Message);
  }

  #end(): void {
    this.#clear();
    this.#platform.hint.set(false);
    this.#channel?.post({ type: "signed-out" } satisfies Message);
  }

  #receive(message: Message): void {
    if (message.type === "session") this.#apply(message.token, message.user);
    else this.#clear();
  }

  #apply(token: Token, user: User): void {
    this.#token = token;
    this.#setState({ status: user.roles.includes("CUSTOMER") ? "signed-in" : "wrong-role", user, error: null });
  }

  #clear(): void {
    this.#token = null;
    this.#setState({ status: "signed-out", user: null, error: null });
  }

  #setState(state: SessionState): void {
    this.#state = state;
    for (const listener of this.#listeners) listener();
  }
}

function toToken(data: AccessToken): Token {
  return { value: data.accessToken, expiresAt: Date.now() + data.expiresIn * 1000 };
}

function signedOut(): ApiError {
  return new ApiError({ code: "UNAUTHORIZED", message: "You are signed out. Log in to continue.", status: 401 });
}
