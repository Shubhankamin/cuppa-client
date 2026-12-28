"use client";

import { useQuery } from "@tanstack/react-query";
import { customerApi } from "@/lib/customer-api";
import { queryKeys } from "@/lib/query/keys";
import { useSession } from "./use-session";

/** The membership in use and the one waiting, as the API sees them now. */
export function useMemberships({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.memberships.current,
    queryFn: ({ signal }) => customerApi.getMemberships(signal),
    enabled,
  });
}

/** Whether to offer the redeem action. The API still decides when a code is asked for. */
export function useCanRedeem(): boolean {
  const signedIn = useSession().status === "signed-in";
  const { data } = useMemberships({ enabled: signedIn });
  return signedIn && (data?.active?.credit?.remainingCredits ?? 0) > 0;
}
