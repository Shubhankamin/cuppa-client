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

/** The public catalogue. No login needed. */
export function createCatalogue(api: ApiClient) {
  return {
    listCafes: (filters: CafeFilters = {}, signal?: AbortSignal) =>
      api.request<CafeSummary[]>("/merchants/cafes", { query: { ...filters }, signal }),
    getCafe: (slug: string) => api.request<CafeDetail>(`/merchants/cafes/${encodeURIComponent(slug)}`),
    listPlans: () => api.request<Plan[]>("/memberships/plans"),
  };
}
