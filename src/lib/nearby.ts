import type { CafeSummary } from "@/types/api";

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export const RADII_KM = [2, 5, 10, 20] as const;
export type RadiusKm = (typeof RADII_KM)[number];
export const DEFAULT_RADIUS_KM: RadiusKm = 5;

type SummaryBranch = CafeSummary["branches"][number];

export interface NearbyCafe {
  cafe: CafeSummary;
  /** The café's closest open branch, which the distance is to. */
  branch: SummaryBranch;
  metres: number;
}

const EARTH_RADIUS_M = 6_371_000;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Straight-line distance (haversine), not the distance by road. */
export function distanceInMetres(from: Coordinates, to: Coordinates): number {
  const a =
    Math.sin(radians(to.latitude - from.latitude) / 2) ** 2 +
    Math.cos(radians(from.latitude)) *
      Math.cos(radians(to.latitude)) *
      Math.sin(radians(to.longitude - from.longitude) / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** "350 m", "1.2 km", "14 km". */
export function formatDistance(metres: number): string {
  const rounded = Math.max(10, Math.round(metres / 10) * 10);
  if (rounded < 1000) return `${rounded} m`;
  const km = metres / 1000;
  return `${km < 9.95 ? Number(km.toFixed(1)) : Math.round(km)} km`;
}

function coordinatesOf({ latitude, longitude }: SummaryBranch): Coordinates | null {
  return latitude === null || longitude === null ? null : { latitude, longitude };
}

/**
 * Sorts cafés by their closest open branch. `unlocated` are cafés that might be in range, but have
 * an open branch without coordinates: they are shown apart, never with a made-up distance.
 */
export function findNearby(cafes: CafeSummary[], from: Coordinates, radiusKm: number) {
  const within: NearbyCafe[] = [];
  const beyond: NearbyCafe[] = [];
  const unlocated: CafeSummary[] = [];

  for (const cafe of cafes) {
    let closest: NearbyCafe | undefined;
    let missing = false;
    for (const branch of cafe.branches) {
      if (branch.status !== "ACTIVE") continue;
      const at = coordinatesOf(branch);
      if (!at) {
        missing = true;
        continue;
      }
      const metres = distanceInMetres(from, at);
      if (!closest || metres < closest.metres) closest = { cafe, branch, metres };
    }
    if (closest && closest.metres <= radiusKm * 1000) within.push(closest);
    else if (missing) unlocated.push(cafe);
    else if (closest) beyond.push(closest);
  }

  const byDistance = (a: NearbyCafe, b: NearbyCafe) =>
    a.metres - b.metres || a.cafe.name.localeCompare(b.cafe.name);
  within.sort(byDistance);
  beyond.sort(byDistance);
  return { within, unlocated, nearestBeyond: beyond[0] };
}

/** The same rule as the API's search: café name or branch locality. */
export function matchesSearch(cafe: CafeSummary, search: string): boolean {
  const text = search.trim().toLowerCase();
  return [cafe.name, ...cafe.branches.map((branch) => branch.locality)].some((value) =>
    value.toLowerCase().includes(text),
  );
}
