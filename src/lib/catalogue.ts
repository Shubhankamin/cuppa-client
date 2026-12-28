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
 * Failures are returned, not thrown: custom errors do not survive the cache. They are kept
 * for a moment only, which also leaves them out of prerendered pages, so a build made
 * while the API is down shows real data as soon as it is back.
 */
export type Loaded<T> = ({ ok: true } & Pick<ApiResponse<T>, "data" | "meta">) | { ok: false; notFound: boolean };

const FRESH = { stale: 60, revalidate: 60, expire: 3600 };
const FAILED = { stale: 0, revalidate: 1, expire: 5 };

const catalogue = createCatalogue(
  // API_URL lets the server use another address than browsers do, such as a private network.
  createApiClient({ baseUrl: process.env.API_URL ?? env.apiUrl, timeoutMs: 8_000 }),
);

async function attempt<T>(request: Promise<ApiResponse<T>>): Promise<Loaded<T>> {
  try {
    const { data, meta } = await request;
    return { ok: true, data, meta };
  } catch (error) {
    return { ok: false, notFound: isApiError(error, "NOT_FOUND") };
  }
}

export async function loadCafes(filters: CafeFilters) {
  "use cache";
  const result = await attempt(catalogue.listCafes(filters));
  cacheLife(result.ok ? FRESH : FAILED);
  return result;
}

export async function loadCafe(slug: string) {
  "use cache";
  const result = await attempt(catalogue.getCafe(slug));
  cacheLife(result.ok ? FRESH : FAILED);
  return result;
}

export async function loadPlans() {
  "use cache";
  const result = await attempt(catalogue.listPlans());
  cacheLife(result.ok ? FRESH : FAILED);
  return result;
}
