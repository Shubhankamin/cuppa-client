/** Chrome, Edge and Samsung Internet hand over their install prompt; it is not in TypeScript's types. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type InstallOption = "installed" | "prompt" | "ios" | "unavailable";

let promptEvent: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** Call once, early: the browser offers its prompt only once per page load. */
export function setUpInstall(): () => void {
  const onPrompt = (event: Event) => {
    // Keeps the browser's own banner away; the account page offers it instead.
    event.preventDefault();
    promptEvent = event as InstallPromptEvent;
    notify();
  };
  const onInstalled = () => {
    promptEvent = null;
    installed = true;
    notify();
  };
  window.addEventListener("beforeinstallprompt", onPrompt);
  window.addEventListener("appinstalled", onInstalled);
  if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
    // Only adds the offline page, so the site works the same if this fails.
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
  }
  return () => {
    window.removeEventListener("beforeinstallprompt", onPrompt);
    window.removeEventListener("appinstalled", onInstalled);
  };
}

export const installStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  get(): InstallOption {
    if (installed || window.matchMedia("(display-mode: standalone)").matches) return "installed";
    if (promptEvent) return "prompt";
    // iPhones and iPads have no prompt. iPads say they are Macs, but Macs have no touch screen.
    const isIos =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
    return isIos ? "ios" : "unavailable";
  },
};

export async function promptInstall(): Promise<void> {
  const event = promptEvent;
  // A prompt can be used once.
  promptEvent = null;
  await event?.prompt();
  notify();
}
