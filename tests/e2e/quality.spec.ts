import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { FakeApi } from "./support/fake-api";
import { membership, notification, plan, redemption } from "./support/fake-customer";

/** What a tool can find: WCAG 2.2 A and AA. Reading order and wording still need a person. */
async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html.slice(0, 160)).join(" | ")}`)).toEqual([]);
}

async function expectFits(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
}

const publicPages = ["/", "/cafes", "/plans", "/how-it-works", "/about", "/faq", "/refund-policy", "/login", "/register", "/forgot-password"];
const customerPages = [
  "/home",
  "/membership",
  "/membership/m-1/refund",
  `/checkout/${plan.id}`,
  "/redeem",
  "/history",
  "/payments",
  "/notifications",
  "/account",
  "/account/notifications",
  "/account/security",
];

for (const path of publicPages) {
  test(`${path} is accessible and fits`, async ({ page }) => {
    const problems: string[] = [];
    // Includes anything the content security policy blocks.
    page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("status")).toHaveCount(0);
    await expectAccessible(page);
    await expectFits(page);
    expect(problems).toEqual([]);
  });
}

for (const path of customerPages) {
  test(`${path} is accessible and fits`, async ({ page, context }) => {
    const api = await FakeApi.install(context, { signedIn: true });
    api.customer.active = membership();
    api.customer.history = [membership()];
    api.customer.redemptions = [redemption(1)];
    api.customer.notifications = [notification(1)];
    const problems: string[] = [];
    page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/^(Loading|Checking)/)).toHaveCount(0);
    await expectAccessible(page);
    await expectFits(page);
    expect(problems).toEqual([]);
  });
}

test("the smallest phones and enlarged text still fit", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  api.customer.active = membership();
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/", "/plans", "/home", "/membership", "/redeem", "/notifications", "/account"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/^(Loading|Checking)/)).toHaveCount(0);
    await expectFits(page);
  }
});

test("search engines and links get what they need", async ({ page, request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /home");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/refund-policy</loc>");

  await page.goto("/plans");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/plans$/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /Membership plans/);
  const image = await page.locator('meta[property="og:image"]').first().getAttribute("content");
  expect((await request.get(new URL(image!).pathname)).ok()).toBe(true);

  await page.goto("/forgot-password");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("pages refuse to be framed and restrict where scripts may talk to", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).toContain("connect-src 'self' http://localhost:4000;");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-powered-by"]).toBeUndefined();
});
