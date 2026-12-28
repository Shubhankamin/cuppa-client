import type { FullConfig } from "@playwright/test";

/** Stops before any test if the site was built for another API, such as staging. */
export default async function requireLocalApi(config: FullConfig) {
  const response = await fetch(config.projects[0]!.use.baseURL!);
  const policy = response.headers.get("content-security-policy") ?? "";
  if (!policy.includes("connect-src 'self' http://localhost:4000;")) {
    throw new Error("This build does not use the local API. Run `npm run build:test` before the browser tests.");
  }
}
