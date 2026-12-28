import { describe, expect, it } from "vitest";
import { collectLocalities, directionsUrl, formatClock, summariseHours } from "@/lib/cafes";
import { cafeJsonLd, toJsonLdScript } from "@/lib/json-ld";
import type { Branch, CafeDetail, CafeSummary, DayOfWeek } from "@/types/api";

const window = (dayOfWeek: DayOfWeek, opensAt = "09:00", closesAt = "22:00") => ({ dayOfWeek, opensAt, closesAt });

const branch: Branch = {
  id: "b1",
  name: "Indiranagar",
  locality: "Indiranagar",
  latitude: null,
  longitude: null,
  status: "ACTIVE",
  addressLine1: "1 Main Road",
  addressLine2: null,
  city: "Bengaluru",
  state: "Karnataka",
  postalCode: "560038",
  phone: null,
  timezone: "Asia/Kolkata",
  operatingHours: [window("MONDAY")],
};

describe("opening hours", () => {
  it("writes 24-hour times the way people say them", () => {
    expect(["00:00", "09:00", "12:00", "21:30"].map(formatClock)).toEqual(["12 am", "9 am", "12 pm", "9:30 pm"]);
  });

  it("joins neighbouring days with the same hours and says which are closed", () => {
    const week = [window("SATURDAY", "10:00", "01:00"), ...(["MONDAY", "TUESDAY", "WEDNESDAY"] as const).map((d) => window(d))];
    expect(summariseHours(week)).toEqual([
      { days: "Mon – Wed", hours: "9 am – 10 pm" },
      { days: "Thu – Fri", hours: "Closed" },
      { days: "Sat", hours: "10 am – 1 am" },
      { days: "Sun", hours: "Closed" },
    ]);
  });

  it("shows every window of a split day", () => {
    const split = [window("MONDAY", "08:00", "12:00"), window("MONDAY", "16:00", "20:00")];
    expect(summariseHours(split)[0]).toEqual({ days: "Mon", hours: "8 am – 12 pm, 4 pm – 8 pm" });
  });

  it("claims nothing when the café gave no hours", () => {
    expect(summariseHours([])).toEqual([]);
  });
});

it("lists each area once, in order", () => {
  const cafe = (...localities: string[]) =>
    ({ branches: localities.map((locality) => ({ locality })) }) as unknown as CafeSummary;
  expect(collectLocalities([cafe("Jayanagar", "Indiranagar"), cafe("Indiranagar")])).toEqual(["Indiranagar", "Jayanagar"]);
});

it("finds a branch without coordinates by its address", () => {
  expect(directionsUrl("A & B", branch)).toContain(encodeURIComponent("A & B, 1 Main Road, Indiranagar, Bengaluru"));
  expect(directionsUrl("A", { ...branch, latitude: 12.9, longitude: 77.6 })).toContain("12.9%2C77.6");
});

it("does not let a café's text close the structured-data script", () => {
  const cafe: CafeDetail = {
    id: "c1",
    name: "</script><script>alert(1)</script>",
    slug: "c",
    description: null,
    logoUrl: null,
    contactPhone: null,
    branches: [branch],
    menu: [],
  };
  const script = toJsonLdScript(cafeJsonLd(cafe));
  expect(script).not.toContain("<");
  expect(JSON.parse(script)["@graph"][0].name).toBe(cafe.name);
});
