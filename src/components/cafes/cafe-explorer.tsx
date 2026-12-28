"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Coffee, Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Pagination } from "@/components/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { catalogue } from "@/lib/api";
import { CAFES_PER_PAGE } from "@/lib/cafes";
import { queryKeys } from "@/lib/query/keys";
import { cn } from "@/lib/utils";
import type { CafeSummary, PageMeta } from "@/types/api";
import { CafeGrid } from "./cafe-card";
import { CafeGridSkeleton } from "./cafe-grid-skeleton";

interface Filters {
  search: string;
  locality: string;
  page: number;
}

/** Search and filters live in the address, so results can be shared and Back works. */
function writeFilters({ search, locality, page }: Filters, mode: "push" | "replace") {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (locality) params.set("locality", locality);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  const url = `${window.location.pathname}${query ? `?${query}` : ""}`;
  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

export function CafeExplorer({
  initial,
  localities,
}: {
  /** The first page, rendered on the server. Null if it could not be loaded there. */
  initial: { data: CafeSummary[]; meta: PageMeta | undefined } | null;
  localities: string[];
}) {
  const params = useSearchParams();
  const filters: Filters = {
    search: (params.get("search") ?? "").trim().slice(0, 100),
    locality: params.get("locality") ?? "",
    page: Math.max(1, Math.trunc(Number(params.get("page"))) || 1),
  };
  const isFirstPage = !filters.search && !filters.locality && filters.page === 1;

  const cafes = useQuery({
    queryKey: queryKeys.cafes.list(filters),
    queryFn: ({ signal }) => catalogue.listCafes({ ...filters, limit: CAFES_PER_PAGE }, signal),
    initialData: isFirstPage && initial ? { ...initial, status: 200 } : undefined,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  return (
    <>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end">
        <SearchBox filters={filters} />
        {localities.length > 0 && <LocalitySelect filters={filters} localities={localities} />}
      </div>

      <p aria-live="polite" className="sr-only">
        {cafes.data?.meta && `${cafes.data.meta.total} cafés found`}
      </p>

      {cafes.isPending ? (
        <CafeGridSkeleton />
      ) : cafes.isError ? (
        <ErrorState error={cafes.error} title="We couldn't load cafés" onRetry={() => void cafes.refetch()} />
      ) : cafes.data.data.length === 0 ? (
        <EmptyState
          icon={Coffee}
          title={isFirstPage ? "Cafés are on their way" : "No cafés match"}
          description={isFirstPage ? "There are no cafés on Cuppa yet." : "Try another name or area."}
          action={
            !isFirstPage && (
              <Button variant="outline" onClick={() => writeFilters({ search: "", locality: "", page: 1 }, "push")}>
                Show all cafés
              </Button>
            )
          }
        />
      ) : (
        <div className={cn("transition-opacity", cafes.isPlaceholderData && "opacity-60")}>
          <CafeGrid cafes={cafes.data.data} />
          {cafes.data.meta && (
            <Pagination
              meta={cafes.data.meta}
              disabled={cafes.isPlaceholderData}
              onPageChange={(page) => {
                writeFilters({ ...filters, page }, "push");
                window.scrollTo({ top: 0 });
              }}
            />
          )}
        </div>
      )}
    </>
  );
}

function SearchBox({ filters }: { filters: Filters }) {
  const id = useId();
  const [text, setText] = useState(filters.search);
  const [applied, setApplied] = useState(filters.search);
  const debounced = useDebouncedValue(text, 300);

  // The address changed by another route (Back, or "Show all cafés"): follow it.
  if (filters.search !== applied) {
    setApplied(filters.search);
    if (filters.search !== text.trim()) setText(filters.search);
  }

  const { locality } = filters;
  useEffect(() => {
    const search = debounced.trim();
    const current = new URLSearchParams(window.location.search).get("search") ?? "";
    // Only for what was typed: `text` may already have moved on.
    if (debounced === text && search !== current) writeFilters({ search, locality, page: 1 }, "replace");
    // Runs when typing pauses, not when the address changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return (
    <div className="flex-1">
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        Search
      </label>
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-3.5 left-3 size-4 text-coffee" />
        <Input
          id={id}
          type="search"
          value={text}
          maxLength={100}
          placeholder="Café or area"
          className="pl-9"
          onChange={(event) => setText(event.target.value)}
        />
      </div>
    </div>
  );
}

function LocalitySelect({ filters, localities }: { filters: Filters; localities: string[] }) {
  const id = useId();
  return (
    <div className="sm:w-56">
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        Area
      </label>
      <select
        id={id}
        value={filters.locality}
        onChange={(event) => writeFilters({ ...filters, locality: event.target.value, page: 1 }, "push")}
        className="h-11 w-full rounded-lg border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
      >
        <option value="">All areas</option>
        {/* A shared link may name an area that is not in the list. */}
        {filters.locality && !localities.includes(filters.locality) && <option>{filters.locality}</option>}
        {localities.map((locality) => (
          <option key={locality}>{locality}</option>
        ))}
      </select>
    </div>
  );
}
