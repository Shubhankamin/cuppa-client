import "server-only";
import { cacheLife } from "next/cache";
import { env } from "@/config/env";
import { createCatalogue, type CafeFilters } from "@/lib/api/catalogue";
import { type ApiResponse, createApiClient } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";

/**
 * Public data for server-rendered pages, cached as long as the API allows (60 seconds).
 * Every customer's page shares this server's one address and so one API rate limit, which
 * the cache keeps us well inside.
 *
 * While the API is down, pages keep the last data they had for up to an hour. With none,
 * the failure is returned, not thrown: custom errors do not survive the cache. It is kept for
 * a moment only, which also leaves it out of prerendered pages, so a build made while the
 * API is down shows real data as soon as it is back.
 */
export type Loaded<T> = ({ ok: true } & Pick<ApiResponse<T>, "data" | "meta">) | { ok: false; notFound: boolean };

const FRESH = { stale: 60, revalidate: 60, expire: 3600 };
const OUTDATED = { stale: 30, revalidate: 10, expire: 3600 };
const FAILED = { stale: 0, revalidate: 1, expire: 5 };
const KEEP_OUTDATED_MS = 60 * 60_000;

const catalogue = createCatalogue(
  // API_URL lets the server use another address than browsers do, such as a private network.
  createApiClient({ baseUrl: process.env.API_URL ?? env.apiUrl, timeoutMs: 8_000 }),
);

/** The last good answer to each request, in this server's memory. Only cafés that exist get in. */
const lastGood = new Map<string, { result: Loaded<unknown>; at: number }>();

/** Call inside a "use cache" function: it also decides how long the result is kept. */
async function attempt<T>(key: string, request: Promise<ApiResponse<T>>): Promise<Loaded<T>> {
  try {
    const { data, meta } = await request;
    const result = { ok: true as const, data, meta };
    lastGood.set(key, { result, at: Date.now() });
    cacheLife(FRESH);
    return result;
  } catch (error) {
    const notFound = isApiError(error, "NOT_FOUND");
    const last = lastGood.get(key);
    if (!notFound && last && Date.now() - last.at < KEEP_OUTDATED_MS) {
      cacheLife(OUTDATED);
      return last.result as Loaded<T>;
    }
    lastGood.delete(key);
    cacheLife(FAILED);
    return { ok: false, notFound };
  }
}

export async function loadCafes(filters: CafeFilters) {
  "use cache";
  return attempt(`cafes ${JSON.stringify(filters)}`, catalogue.listCafes(filters));
}

export async function loadCafe(slug: string) {
  "use cache";
  return attempt(`cafe ${slug}`, catalogue.getCafe(slug));
}

export async function loadPlans() {
  "use cache";
  return attempt("plans", catalogue.listPlans());
}
