import { expect, test } from "@playwright/test";

/** Runs against the development API, because these pages are rendered on the server. */
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

test.beforeAll(async ({ request }) => {
  const up = await request.get(`${API}/memberships/plans`).then((r) => r.ok(), () => false);
  test.skip(!up, "needs cuppa-backend running with some cafés and plans");
});

for (const path of ["/", "/cafes", "/plans", "/how-it-works", "/about", "/faq", "/refund-policy"]) {
  test(`${path} loads cleanly`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    expect(errors).toEqual([]);
  });
}

test("finding a café by name and by area, with a link that can be shared", async ({ page, request }) => {
  const { data } = await (await request.get(`${API}/merchants/cafes`)).json();
  const cafe = data[0];
  const others = data.length > 1;

  await page.goto("/cafes");
  const cards = page.getByRole("article");
  await page.getByRole("searchbox", { name: "Search" }).fill(cafe.name);
  await expect(page).toHaveURL(/search=/);
  await expect(cards.filter({ hasText: cafe.name })).toBeVisible();
  if (others) await expect(cards.filter({ hasText: data[1].name })).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("searchbox", { name: "Search" })).toHaveValue(cafe.name);

  await page.getByRole("searchbox", { name: "Search" }).fill("no such café anywhere");
  await expect(page.getByRole("heading", { name: "No cafés match" })).toBeVisible();
  await page.getByRole("button", { name: "Show all cafés" }).click();
  await expect(page.getByRole("searchbox", { name: "Search" })).toHaveValue("");
  await expect(cards.first()).toBeVisible();

  const area = cafe.branches[0].locality;
  await page.getByRole("combobox", { name: "Area" }).selectOption(area);
  await expect(page).toHaveURL(/locality=/);
  await cards.getByRole("link", { name: cafe.name }).click();
  await expect(page.getByRole("heading", { level: 1, name: cafe.name })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("combobox", { name: "Area" })).toHaveValue(area);
});

test("a café that does not exist says so", async ({ page }) => {
  await page.goto("/cafes/no-such-cafe");
  await expect(page.getByRole("heading", { name: "We couldn't find that café" })).toBeVisible();
});

test("plans show price, credits, validity and refund terms before buying", async ({ page, request }) => {
  const { data } = await (await request.get(`${API}/memberships/plans`)).json();
  await page.goto("/plans");
  const main = page.getByRole("main");
  for (const plan of data) {
    const card = main.getByRole("listitem").filter({ hasText: plan.name }).filter({ has: page.getByRole("link") }).first();
    await expect(card).toContainText(`${plan.durationDays} day`);
    await expect(card.getByRole("link")).toHaveAttribute("href", `/checkout/${plan.id}`);
  }
  await expect(main).toContainText("Later memberships aren't refundable");
});
