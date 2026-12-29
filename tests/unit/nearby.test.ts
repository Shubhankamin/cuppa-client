import { describe, expect, it } from "vitest";
import { createCatalogue } from "@/lib/api/catalogue";
import type { ApiClient } from "@/lib/api/client";
import { distanceInMetres, findNearby, formatDistance, matchesSearch } from "@/lib/nearby";
import type { BranchStatus, CafeSummary } from "@/types/api";

const here = { latitude: 12.97, longitude: 77.64 };
/** About this many kilometres north of `here`. */
const north = (km: number) => ({ latitude: here.latitude + km / 111.195, longitude: here.longitude });
const nowhere = { latitude: null, longitude: null };

type Place = { latitude: number | null; longitude: number | null; status?: BranchStatus };
const cafe = (name: string, ...places: Place[]): CafeSummary => ({
  id: name,
  name,
  slug: name.toLowerCase(),
  description: null,
  logoUrl: null,
  redeemableBeverageCount: 1,
  branches: places.map((place, index) => ({
    id: `${name}-${index}`,
    name: `${name} ${index}`,
    locality: `Area ${index}`,
    status: "ACTIVE",
    ...place,
  })),
});
const names = (cafes: { cafe: CafeSummary }[]) => cafes.map((entry) => entry.cafe.name);

describe("distance", () => {
  it("measures between real places", () => {
    // Indiranagar to Koramangala, Bengaluru.
    const metres = distanceInMetres({ latitude: 12.9719, longitude: 77.6412 }, { latitude: 12.9352, longitude: 77.6245 });
    expect(metres).toBeGreaterThan(4_400);
    expect(metres).toBeLessThan(4_550);
    expect(distanceInMetres(here, here)).toBe(0);
  });

  it("is written in metres under 1 km and in kilometres from there", () => {
    expect([0, 347, 994, 996, 1000, 1240, 9_940, 9_960, 14_400].map(formatDistance)).toEqual([
      "10 m", "350 m", "990 m", "1 km", "1 km", "1.2 km", "9.9 km", "10 km", "14 km",
    ]);
  });
});

describe("nearby cafés", () => {
  it("come nearest first", () => {
    const { within } = findNearby([cafe("Far", north(4)), cafe("Near", north(1)), cafe("Middle", north(2))], here, 5);
    expect(names(within)).toEqual(["Near", "Middle", "Far"]);
  });

  it.each([[2, 1], [5, 2], [10, 3], [20, 4]])("within %i km are %i of these", (radius, count) => {
    const cafes = [cafe("A", north(1.9)), cafe("B", north(4.9)), cafe("C", north(9.9)), cafe("D", north(19.9))];
    expect(findNearby(cafes, here, radius).within).toHaveLength(count);
  });

  it("are measured to their closest open branch", () => {
    const { within } = findNearby([cafe("A", north(4), north(1), { ...north(0.1), status: "TEMPORARILY_CLOSED" })], here, 5);
    expect(within).toHaveLength(1);
    expect(within[0]!.branch.locality).toBe("Area 1");
    expect(within[0]!.metres).toBeCloseTo(1000, -1);
  });

  it("without coordinates are kept apart, with no distance", () => {
    const { within, unlocated } = findNearby([cafe("Unknown", nowhere), cafe("Known", north(1))], here, 5);
    expect(names(within)).toEqual(["Known"]);
    expect(unlocated.map(({ name }) => name)).toEqual(["Unknown"]);
  });

  it("may be near through a branch without coordinates", () => {
    const { within, unlocated } = findNearby([cafe("Both", north(50), nowhere)], here, 5);
    expect(within).toEqual([]);
    expect(unlocated).toHaveLength(1);
  });

  it("can be none, and then the closest one is known", () => {
    const { within, nearestBeyond } = findNearby([cafe("B", north(30)), cafe("A", north(8))], here, 5);
    expect(within).toEqual([]);
    expect(nearestBeyond!.cafe.name).toBe("A");
    expect(findNearby([], here, 5)).toEqual({ within: [], unlocated: [], nearestBeyond: undefined });
  });

  it("leaves out a café whose only branch is closed for now", () => {
    const closed = findNearby([cafe("Closed", { ...north(1), status: "TEMPORARILY_CLOSED" })], here, 5);
    expect(closed).toEqual({ within: [], unlocated: [], nearestBeyond: undefined });
  });

  it("are searched by name and area", () => {
    expect(matchesSearch(cafe("Kaapi Lane", north(1)), " kaapi ")).toBe(true);
    expect(matchesSearch(cafe("Kaapi Lane", north(1)), "area 0")).toBe(true);
    expect(matchesSearch(cafe("Kaapi Lane", north(1)), "tea")).toBe(false);
  });
});

it("loads every page of cafés", async () => {
  const pages: unknown[] = [];
  const api = {
    request: async (_path: string, { query }: { query: { page: number } }) => {
      pages.push(query.page);
      return { data: [cafe(`Page ${query.page}`, nowhere)], meta: { page: query.page, limit: 100, total: 3, totalPages: 3 } };
    },
  } as unknown as ApiClient;
  const cafes = await createCatalogue(api).listAllCafes();
  expect(cafes.map(({ name }) => name)).toEqual(["Page 1", "Page 2", "Page 3"]);
  expect(pages).toEqual([1, 2, 3]);
});
