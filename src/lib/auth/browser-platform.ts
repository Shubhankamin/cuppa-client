import { isApiError } from "@/lib/api/errors";
import type { SessionPlatform } from "./session";

const LOCK = "cuppa-auth";
const CHANNEL = "cuppa-auth";
const HINT_KEY = "cuppa.has-session";
const REFRESH_KEY = "cuppa.refresh-started";
/** How long a refresh cut off by closing its page may still take to store its cookie. */
const CUT_OFF_REFRESH_MS = 2_000;

function readRefreshStart(): number {
  try {
    return Number(localStorage.getItem(REFRESH_KEY));
  } catch {
    return 0;
  }
}

function writeRefreshStart(time: number | null) {
  try {
    if (time === null) localStorage.removeItem(REFRESH_KEY);
    else localStorage.setItem(REFRESH_KEY, String(time));
  } catch {}
}

export const browserPlatform: SessionPlatform = {
  async exclusive(task) {
    // Browsers without Web Locks still share one refresh per tab.
    return navigator.locks ? await navigator.locks.request(LOCK, task) : task();
  },

  async guardRefresh(task) {
    // The lock ends with its page, but a refresh sent with keepalive does not. A start time
    // that nobody cleared means one was cut off, and its cookie may still be on the way.
    const waited = Date.now() - readRefreshStart();
    if (waited >= 0 && waited < CUT_OFF_REFRESH_MS) {
      await new Promise((resolve) => setTimeout(resolve, CUT_OFF_REFRESH_MS - waited));
    }
    writeRefreshStart(Date.now());
    try {
      const result = await task();
      writeRefreshStart(null);
      return result;
    } catch (error) {
      // Without an answer the API may still be working on it.
      if (isApiError(error) && error.status > 0) writeRefreshStart(null);
      throw error;
    }
  },

  openChannel(onMessage) {
    // Same-origin and in memory only, so passing the access token does not store it.
    const channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = (event) => onMessage(event.data);
    return { post: (message) => channel.postMessage(message), close: () => channel.close() };
  },

  // Storage can be blocked. Then public pages show a guest, and signed-in pages still ask the API.
  hint: {
    get() {
      try {
        return localStorage.getItem(HINT_KEY) === "1";
      } catch {
        return false;
      }
    },
    set(value) {
      try {
        if (value) localStorage.setItem(HINT_KEY, "1");
        else localStorage.removeItem(HINT_KEY);
      } catch {}
    },
  },
};
