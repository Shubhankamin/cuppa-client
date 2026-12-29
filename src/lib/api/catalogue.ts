import type { CafeDetail, CafeSummary, Plan } from "@/types/api";
import type { ApiClient } from "./client";

export interface CafeFilters {
  /** Café name or branch locality. */
  search?: string;
  /** One exact locality. */
  locality?: string;
  page?: number;
  limit?: number;
}

/** The most cafés the API returns at once. */
const MAX_PAGE_SIZE = 100;

/** The public catalogue. No login needed. */
export function createCatalogue(api: ApiClient) {
  const listCafes = (filters: CafeFilters = {}, signal?: AbortSignal) =>
    api.request<CafeSummary[]>("/merchants/cafes", { query: { ...filters }, signal });

  return {
    listCafes,
    /** Every café, for sorting by distance: the API cannot do that (docs/api-contract.md, gap 6). */
    async listAllCafes(signal?: AbortSignal): Promise<CafeSummary[]> {
      const first = await listCafes({ page: 1, limit: MAX_PAGE_SIZE }, signal);
      const others = Array.from({ length: (first.meta?.totalPages ?? 1) - 1 }, (_, index) =>
        listCafes({ page: index + 2, limit: MAX_PAGE_SIZE }, signal),
      );
      return [first, ...(await Promise.all(others))].flatMap((page) => page.data);
    },
    getCafe: (slug: string) => api.request<CafeDetail>(`/merchants/cafes/${encodeURIComponent(slug)}`),
    listPlans: () => api.request<Plan[]>("/memberships/plans"),
  };
}
