import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { FakeApi } from "./support/fake-api";
import { membership } from "./support/fake-customer";

async function memberApi(context: BrowserContext) {
  const api = await FakeApi.install(context, { signedIn: true });
  api.customer.active = membership();
  return api;
}

const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });
const code = (page: Page) => page.getByRole("img", { name: "Your QR code" });

async function showCode(page: Page) {
  await page.goto("/redeem");
  await page.getByRole("button", { name: "Show my code" }).click();
  await expect(code(page)).toBeVisible();
}

test("a scanned code becomes a confirmed drink", async ({ page, context }) => {
  const api = await memberApi(context);
  await page.goto("/redeem");
  await expect(heading(page, "Redeem a drink")).toBeVisible();
  expect(api.countOf("/redemptions/tokens")).toBe(0);

  await page.getByRole("button", { name: "Show my code" }).click();
  await expect(code(page)).toBeVisible();
  await expect(page.getByRole("timer")).toContainText(/^0:5\d|^1:00/);
  await expect(page.getByText("7 credits left. 0 of 2 drinks used today.")).toBeVisible();

  api.customer.scan();
  await expect(heading(page, "Enjoy your Filter Kaapi 0")).toBeFocused();
  await expect(code(page)).toHaveCount(0);
  await expect(page.getByText("1 credit used, 6 left")).toBeVisible();

  const polls = api.countOf("/redemptions/tokens/token-1");
  await page.waitForTimeout(3_500);
  expect(api.countOf("/redemptions/tokens/token-1")).toBe(polls);
});

test("a code that runs out is hidden, and a new one is always a tap", async ({ page, context }) => {
  const api = await memberApi(context);
  api.customer.tokenTtlSeconds = 2;
  await showCode(page);
  // The countdown ends first: the code goes, but nothing is claimed until the API answers.
  await expect(heading(page, "Checking your code")).toBeVisible();
  await expect(code(page)).toHaveCount(0);
  api.customer.tokens[0]!.status = "EXPIRED";
  await expect(heading(page, "Your code ran out")).toBeVisible();
  expect(api.countOf("/redemptions/tokens")).toBe(1);
  await page.getByRole("button", { name: "Get a new code" }).click();
  await expect(code(page)).toBeVisible();
});

test("a code scanned in the last second still counts", async ({ page, context }) => {
  const api = await memberApi(context);
  api.customer.tokenTtlSeconds = 2;
  await showCode(page);
  api.customer.scan();
  await expect(heading(page, "Enjoy your Filter Kaapi 0")).toBeVisible();
});

test("a second screen replaces the code on the first", async ({ page, context }) => {
  await memberApi(context);
  await showCode(page);
  const other = await context.newPage();
  await showCode(other);
  await page.bringToFront();
  await expect(heading(page, "This code was replaced")).toBeVisible();
});

test("the token never leaves the page, and is gone after leaving it", async ({ page, context }) => {
  const api = await memberApi(context);
  const logs: string[] = [];
  page.on("console", (message) => logs.push(message.text()));
  await showCode(page);
  const stored = () =>
    page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href, document.cookie]));
  expect(await stored()).not.toContain("secret-token");
  expect(await page.content()).not.toContain("secret-token");

  // Next.js keeps the page alive but hidden: it must neither poll nor hold the code.
  await page.getByRole("link", { name: "Cuppa" }).click();
  await expect(heading(page, "Hello, Asha")).toBeVisible();
  const polls = api.countOf("/redemptions/tokens/token-1");
  await page.waitForTimeout(3_500);
  expect(api.countOf("/redemptions/tokens/token-1")).toBe(polls);
  await page.goBack();
  await expect(heading(page, "Redeem a drink")).toBeVisible();
  await expect(code(page)).toHaveCount(0);
  expect(logs.join()).not.toContain("secret-token");
  expect(await stored()).not.toContain("secret-token");
});

test("losing the connection keeps the code and says so", async ({ page, context }) => {
  const api = await memberApi(context);
  await showCode(page);
  api.refusals.set("/redemptions/tokens/token-1", { status: 503, code: "SERVICE_UNAVAILABLE" });
  await expect(page.getByText("We can't reach Cuppa right now.")).toBeVisible();
  await expect(code(page)).toBeVisible();
  api.customer.scan();
  api.refusals.clear();
  await expect(heading(page, "Enjoy your Filter Kaapi 0")).toBeVisible();
});

test("cancelling a code", async ({ page, context }) => {
  const api = await memberApi(context);
  await showCode(page);
  await page.getByRole("button", { name: "Cancel this code" }).click();
  await expect(page.getByRole("button", { name: "Show my code" })).toBeVisible();
  expect(api.customer.tokens[0]!.status).toBe("REVOKED");
});

test("why there is no code", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  await page.goto("/redeem");
  await expect(page.getByRole("heading", { name: "Start with a membership" })).toBeVisible();

  api.customer.active = membership();
  api.refusals.set("/redemptions/tokens", {
    status: 422,
    code: "DAILY_LIMIT_REACHED",
    message: "You have used today's limit of 2 drinks. Come back tomorrow!",
  });
  await page.reload();
  await page.getByRole("button", { name: "Show my code" }).click();
  await expect(heading(page, "That's all for today")).toBeVisible();
  await expect(page.getByText("You have used today's limit of 2 drinks.")).toBeVisible();

  api.refusals.set("/redemptions/tokens", { status: 422, code: "INSUFFICIENT_CREDITS" });
  await page.reload();
  await page.getByRole("button", { name: "Show my code" }).click();
  await expect(heading(page, "You've used all your credits")).toBeVisible();
});
