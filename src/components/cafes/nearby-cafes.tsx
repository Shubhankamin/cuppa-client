"use client";

import { useQuery } from "@tanstack/react-query";
import { Coffee } from "lucide-react";
import { useId, useState } from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Pagination } from "@/components/pagination";
import { Button } from "@/components/ui/button";
import type { CurrentLocation } from "@/hooks/use-current-location";
import { catalogue } from "@/lib/api";
import { CAFES_PER_PAGE } from "@/lib/cafes";
import {
  DEFAULT_RADIUS_KM,
  findNearby,
  formatDistance,
  matchesSearch,
  type NearbyCafe,
  RADII_KM,
  type RadiusKm,
} from "@/lib/nearby";
import { plural } from "@/lib/plural";
import { queryKeys } from "@/lib/query/keys";
import { CafeCard, CafeGrid } from "./cafe-card";
import { CafeGridSkeleton } from "./cafe-grid-skeleton";

/** A position less certain than this is worth mentioning next to distances. */
const ROUGH_ACCURACY_M = 1_000;

/**
 * Cafés by distance. The API decides which cafés take part; the distances are worked out here,
 * so the customer's position never leaves the browser.
 */
export function NearbyCafes({
  position,
  search,
  onShowAll,
}: {
  position: CurrentLocation;
  search: string;
  onShowAll: () => void;
}) {
  const [radius, setRadius] = useState<RadiusKm>(DEFAULT_RADIUS_KM);
  const cafes = useQuery({
    queryKey: queryKeys.cafes.everything,
    queryFn: ({ signal }) => catalogue.listAllCafes(signal),
    staleTime: 60_000,
  });

  if (cafes.isPending) return <CafeGridSkeleton />;
  if (cafes.isError) {
    return <ErrorState error={cafes.error} title="We couldn't load cafés" onRetry={() => void cafes.refetch()} />;
  }

  const matching = search ? cafes.data.filter((cafe) => matchesSearch(cafe, search)) : cafes.data;
  const { within, unlocated, nearestBeyond } = findNearby(matching, position, radius);
  const widerRadius = nearestBeyond && RADII_KM.find((km) => nearestBeyond.metres <= km * 1000);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 aria-live="polite" className="text-lg font-semibold">
            {plural(within.length, "café")} within {radius} km of you
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Nearest first, in a straight line.
            {position.accuracy > ROUGH_ACCURACY_M &&
              ` Your location is approximate, so distances can be off by about ${formatDistance(position.accuracy)}.`}
          </p>
        </div>
        <RadiusSelect value={radius} onChange={setRadius} />
      </div>

      {within.length > 0 ? (
        // A new search, radius or position starts again at the first page.
        <NearbyPages key={`${radius} ${search} ${position.latitude} ${position.longitude}`} cafes={within} />
      ) : (
        <EmptyState
          icon={Coffee}
          title={search ? "No nearby cafés match" : "No cafés nearby"}
          description={
            nearestBeyond
              ? `The closest is ${nearestBeyond.cafe.name} in ${nearestBeyond.branch.locality}, ${formatDistance(nearestBeyond.metres)} away.`
              : search
                ? "Try another name or area."
                : undefined
          }
          action={
            widerRadius ? (
              <Button variant="outline" onClick={() => setRadius(widerRadius)}>
                Search within {widerRadius} km
              </Button>
            ) : (
              <Button variant="outline" onClick={onShowAll}>
                Show all cafés
              </Button>
            )
          }
        />
      )}

      {unlocated.length > 0 && (
        <section aria-labelledby="unlocated-cafes" className="mt-10">
          <h2 id="unlocated-cafes" className="text-lg font-semibold">
            Distance unknown
          </h2>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">
            We don&apos;t have exact locations for these cafés yet. Check their area to see if they&apos;re close.
          </p>
          <CafeGrid cafes={unlocated} />
        </section>
      )}
    </>
  );
}

function NearbyPages({ cafes }: { cafes: NearbyCafe[] }) {
  const [page, setPage] = useState(1);
  const totalPages = Math.ceil(cafes.length / CAFES_PER_PAGE);
  // The list can shrink when it is loaded again.
  const current = Math.min(page, totalPages);
  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cafes.slice((current - 1) * CAFES_PER_PAGE, current * CAFES_PER_PAGE).map((nearest) => (
          <li key={nearest.cafe.id}>
            <CafeCard cafe={nearest.cafe} nearest={nearest} />
          </li>
        ))}
      </ul>
      <Pagination
        meta={{ page: current, limit: CAFES_PER_PAGE, total: cafes.length, totalPages }}
        onPageChange={(next) => {
          setPage(next);
          window.scrollTo({ top: 0 });
        }}
      />
    </>
  );
}

function RadiusSelect({ value, onChange }: { value: RadiusKm; onChange: (radius: RadiusKm) => void }) {
  const id = useId();
  return (
    <div className="flex items-center gap-3">
      <label htmlFor={id} className="text-sm font-medium">
        Within
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(RADII_KM.find((km) => km === Number(event.target.value)) ?? DEFAULT_RADIUS_KM)}
        className="h-11 rounded-lg border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
      >
        {RADII_KM.map((km) => (
          <option key={km} value={km}>
            {km} km
          </option>
        ))}
      </select>
    </div>
  );
}
