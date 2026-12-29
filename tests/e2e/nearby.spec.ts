import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import type { CafeSummary } from "../../src/types/api";

/** Finding cafés by location, with a fake catalogue in the browser. */
const HERE = { latitude: 12.97, longitude: 77.64 };
const north = (km: number) => ({ latitude: HERE.latitude + km / 111.195, longitude: HERE.longitude });

const cafe = (name: string, locality: string, at: { latitude: number | null; longitude: number | null }): CafeSummary => ({
  id: name,
  name,
  slug: name.toLowerCase().replaceAll(" ", "-"),
  description: null,
  logoUrl: null,
  redeemableBeverageCount: 3,
  branches: [{ id: `${name}-1`, name: locality, locality, status: "ACTIVE", ...at }],
});

const CAFES = [
  cafe("Alpha Roast", "Hebbal", north(8)),
  cafe("Bean Street", "Domlur", north(3.2)),
  cafe("Corner Cup", "Indiranagar", north(0.45)),
  cafe("Distant Brew", "Mysuru", north(120)),
  cafe("Early Bird", "Jayanagar", { latitude: null, longitude: null }),
];

async function open(page: Page, cafes = CAFES) {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.route("http://localhost:4000/api/v1/merchants/cafes?*", (route) => {
    const query = new URL(route.request().url()).searchParams;
    const locality = query.get("locality");
    const found = cafes.filter((each) => !locality || each.branches.some((branch) => branch.locality === locality));
    return route.fulfill({
      headers: {
        "Access-Control-Allow-Origin": route.request().headers().origin ?? "http://localhost:3100",
        "Access-Control-Allow-Credentials": "true",
      },
      json: { success: true, message: "ok", data: found, meta: { page: 1, limit: 100, total: found.length, totalPages: 1 } },
    });
  });
  await page.goto("/cafes");
  return requests;
}

const useMyLocation = (page: Page) => page.getByRole("button", { name: "Use my location" }).click();
const cardNames = (page: Page) => page.getByRole("article").getByRole("heading").allTextContents();

test.describe("with location allowed", () => {
  test.use({ geolocation: HERE, permissions: ["geolocation"] });

  test("shows the nearest cafés first, and more in a wider radius", async ({ page }) => {
    const requests = await open(page);
    await useMyLocation(page);
    await expect(page.getByRole("heading", { name: "2 cafés within 5 km of you" })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Area" }).locator("option:checked")).toHaveText("Near me");
    expect(await cardNames(page)).toEqual(["Corner Cup", "Bean Street", "Early Bird"]);

    const cards = page.getByRole("article");
    await expect(cards.nth(0)).toContainText("450 m");
    await expect(cards.nth(1)).toContainText("3.2 km");
    await expect(page.getByRole("region", { name: "Distance unknown" })).toContainText("Early Bird");
    await expect(cards.filter({ hasText: "Early Bird" })).not.toContainText(/\d (m|km)\b/);

    const radius = page.getByRole("combobox", { name: "Within" });
    const before = requests.length;
    await radius.selectOption("2");
    await expect(page.getByRole("heading", { name: "1 café within 2 km of you" })).toBeVisible();
    await radius.selectOption("10");
    await expect(page.getByRole("heading", { name: "3 cafés within 10 km of you" })).toBeVisible();
    expect(requests.slice(before).filter((url) => url.includes("/merchants/cafes"))).toEqual([]);
  });

  test("never sends or stores the position, and never calls Google", async ({ page }) => {
    const requests = await open(page);
    await useMyLocation(page);
    await expect(page.getByRole("heading", { name: /within 5 km/ })).toBeVisible();
    expect(requests.filter((url) => /12\.97|77\.64|googleapis|latitude/.test(url))).toEqual([]);
    expect(page.url()).not.toContain("12.97");
    const stored = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]));
    expect(stored).not.toContain("12.97");
  });

  test("searches among nearby cafés, and choosing an area leaves them", async ({ page }) => {
    await open(page);
    await useMyLocation(page);
    await page.getByRole("searchbox", { name: "Search" }).fill("bean");
    await expect(page.getByRole("heading", { name: "1 café within 5 km of you" })).toBeVisible();
    await page.getByRole("combobox", { name: "Area" }).selectOption("");
    await expect(page.getByRole("button", { name: "Use my location" })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Within" })).toHaveCount(0);
  });

  test("returning from a café keeps the nearby list", async ({ page }) => {
    await open(page);
    await useMyLocation(page);
    await page.getByRole("combobox", { name: "Within" }).selectOption("10");
    await page.getByRole("link", { name: "Corner Cup" }).click();
    await expect(page).toHaveURL(/\/cafes\/corner-cup/);
    await page.goBack();
    await expect(page.getByRole("heading", { name: "3 cafés within 10 km of you" })).toBeVisible();
  });

  test("says when nothing is near, and offers a radius that finds something", async ({ page }) => {
    await open(page, [CAFES[0]!, CAFES[3]!]);
    await useMyLocation(page);
    await expect(page.getByRole("heading", { name: "No cafés nearby" })).toBeVisible();
    await expect(page.getByText("The closest is Alpha Roast in Hebbal, 8 km away.")).toBeVisible();
    await page.getByRole("button", { name: "Search within 10 km" }).click();
    await expect(page.getByRole("article")).toHaveCount(1);
  });

  test("pages a long list", async ({ page }) => {
    await open(page, Array.from({ length: 14 }, (_, i) => cafe(`Café ${i + 1}`, "Indiranagar", north(0.2 + i / 10))));
    await useMyLocation(page);
    await expect(page.getByRole("article")).toHaveCount(12);
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("article")).toHaveCount(2);
    await page.getByRole("combobox", { name: "Within" }).selectOption("2");
    await expect(page.getByRole("article")).toHaveCount(12);
  });

  test("fits the screen and passes accessibility checks", async ({ page }) => {
    await open(page);
    await useMyLocation(page);
    await expect(page.getByRole("heading", { name: /within 5 km/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  test("offers a retry when cafés cannot be loaded", async ({ page }) => {
    await open(page);
    await page.route("http://localhost:4000/api/v1/merchants/cafes?*", (route) => route.abort());
    await useMyLocation(page);
    // Failed loads are retried a few times first.
    await expect(page.getByRole("heading", { name: "We couldn't load cafés" })).toBeVisible({ timeout: 20_000 });
    await page.unroute("http://localhost:4000/api/v1/merchants/cafes?*");
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  });
});

test("does not ask for the location until the button is pressed", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = () => {
      document.documentElement.dataset.asked = "yes";
    };
  });
  await open(page);
  await expect(page.getByRole("button", { name: "Use my location" })).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-asked");
  await useMyLocation(page);
  await expect(page.locator("html")).toHaveAttribute("data-asked", "yes");
  await expect(page.getByRole("button", { name: "Finding you…" })).toBeVisible();
});

test("a refused location leaves the chosen area and search working", async ({ page }) => {
  // Chromium refuses by itself when a test has not granted the permission.
  await open(page);
  await page.goto("/cafes?locality=Domlur");
  await expect(page.getByRole("article")).toHaveCount(1);
  await useMyLocation(page);
  await expect(page.getByText(/Your browser is blocking your location/)).toBeVisible();
  await expect(page).toHaveURL(/locality=Domlur/);
  await expect(page.getByRole("article")).toHaveCount(1);
});

for (const [code, message] of [[2, "We couldn't find your location."], [3, "Finding your location took too long."]] as const) {
  test(`location error ${code} is explained`, async ({ page }) => {
    await page.addInitScript((code) => {
      navigator.geolocation.getCurrentPosition = (_found, failed) => failed?.({ code } as GeolocationPositionError);
    }, code);
    await open(page);
    await useMyLocation(page);
    await expect(page.getByText(message)).toBeVisible();
    await expect(page.getByRole("article").first()).toBeVisible();
  });
}
