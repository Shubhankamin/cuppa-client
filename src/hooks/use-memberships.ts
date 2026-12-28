"use client";

import { useQuery } from "@tanstack/react-query";
import { customerApi } from "@/lib/customer-api";
import { queryKeys } from "@/lib/query/keys";

/** The membership in use and the one waiting, as the API sees them now. */
export function useMemberships({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.memberships.current,
    queryFn: ({ signal }) => customerApi.getMemberships(signal),
    enabled,
  });
}
