export const DEFAULT_SIGNED_IN_PATH = "/home";

/**
 * Where to go after signing in, from `?next=`. Anyone can write that link, so only a
 * path on this site is accepted: "//evil.example" and "/\evil.example" are other sites.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next?.startsWith("/")) return DEFAULT_SIGNED_IN_PATH;
  const base = "https://cuppa.invalid";
  try {
    const url = new URL(next, base);
    return url.origin === base ? `${url.pathname}${url.search}${url.hash}` : DEFAULT_SIGNED_IN_PATH;
  } catch {
    return DEFAULT_SIGNED_IN_PATH;
  }
}

export function loginPath(next: string): string {
  return `/login?next=${encodeURIComponent(next)}`;
}
