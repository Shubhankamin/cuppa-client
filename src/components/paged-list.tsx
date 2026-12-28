"use client";

import { keepPreviousData, type QueryKey, useQuery } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingList } from "@/components/feedback/loading-list";
import { Pagination } from "@/components/pagination";
import type { ApiResponse } from "@/lib/api/client";
import { cn } from "@/lib/utils";

/** A list the API pages through, with its loading, empty and error states. */
export function PagedList<T extends { id: string }>({
  label,
  queryKey,
  load,
  empty,
  children,
}: {
  /** Names the list for screen readers, e.g. "Payments". */
  label: string;
  queryKey: (page: { page: number }) => QueryKey;
  load: (page: { page: number }, signal: AbortSignal) => Promise<ApiResponse<T[]>>;
  empty: ReactNode;
  children: (item: T) => ReactNode;
}) {
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: queryKey({ page }),
    queryFn: ({ signal }) => load({ page }, signal),
    placeholderData: keepPreviousData,
  });

  if (list.isPending) return <LoadingList label={`Loading ${label.toLowerCase()}`} />;
  if (list.isError) return <ErrorState error={list.error} onRetry={() => void list.refetch()} />;
  const { data: items, meta } = list.data;
  if (items.length === 0 && page === 1) return empty;
  return (
    <div className={cn("transition-opacity", list.isPlaceholderData && "opacity-60")}>
      <ul aria-label={label} className="divide-y border-y">
        {items.map((item) => (
          <li key={item.id}>{children(item)}</li>
        ))}
      </ul>
      {meta && <Pagination meta={meta} disabled={list.isPlaceholderData} onPageChange={setPage} />}
    </div>
  );
}
