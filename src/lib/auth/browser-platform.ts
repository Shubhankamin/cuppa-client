import type { SessionPlatform } from "./session";

const LOCK = "cuppa-auth";
const CHANNEL = "cuppa-auth";
const HINT_KEY = "cuppa.has-session";

export const browserPlatform: SessionPlatform = {
  async exclusive(task) {
    // Browsers without Web Locks still share one refresh per tab.
    return navigator.locks ? await navigator.locks.request(LOCK, task) : task();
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
