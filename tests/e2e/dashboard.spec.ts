import { expect, test } from "@playwright/test";
import { FakeApi } from "./support/fake-api";
import { fromNow, membership, notification, redemption } from "./support/fake-customer";

test("the dashboard shows the API's credits, dates and activity", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  // Numbers that do not add up, to prove they are shown and not worked out.
  api.customer.active = membership({ credit: { totalCredits: 8, remainingCredits: 5, expiresAt: fromNow(29) } });
  api.customer.scheduled = membership({ id: "m-2", status: "SCHEDULED", startsAt: fromNow(29), credit: null });
  api.customer.redemptions = [1, 2, 3, 4].map((n) => redemption(n));
  api.customer.notifications = [notification(1)];
  await page.goto("/home");

  await expect(page.getByRole("heading", { level: 1, name: "Hello, Asha" })).toBeVisible();
  const card = page.getByRole("region", { name: "Your membership", exact: true });
  await expect(card).toContainText("5of 8 credits left");
  await expect(card.getByRole("link", { name: "Redeem a drink" })).toHaveAttribute("href", "/redeem");
  await expect(page.getByRole("region", { name: "Your next membership" })).toContainText("Next: Monthly");
  await expect(page.getByRole("region", { name: "Recent coffees" }).getByRole("listitem")).toHaveCount(3);
  await expect(page.getByRole("region", { name: "Updates" })).toContainText("Update 1");
  await expect(page.getByRole("region", { name: "Payments" })).toContainText("Your payments will appear here.");
});

test("redeem is offered in the navigation only with credits to use", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  const phone = (page.viewportSize()?.width ?? 0) < 768;
  const redeem = page.getByRole(phone ? "navigation" : "banner", phone ? { name: "Main" } : {}).getByRole("link", { name: "Redeem" });

  await page.goto("/home");
  await expect(page.getByRole("heading", { name: "Start with a membership" })).toBeVisible();
  await expect(redeem).toHaveCount(0);

  api.customer.active = membership({ credit: { totalCredits: 8, remainingCredits: 0, expiresAt: fromNow(29) } });
  await page.reload();
  await expect(page.getByText("You've used all your credits on this membership.")).toBeVisible();
  await expect(redeem).toHaveCount(0);

  api.customer.active = membership();
  await page.reload();
  await expect(redeem).toBeVisible();
  // Explore is a public page, but keeps the signed-in navigation on phones.
  if (phone) {
    await page.goto("/cafes");
    await expect(redeem).toBeVisible();
  }
});

test("a failed part of the dashboard can be loaded again without losing the rest", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  api.customer.active = membership();
  api.refusals.set("/redemptions/me", { status: 429, code: "RATE_LIMITED" });
  await page.goto("/home");
  const coffees = page.getByRole("region", { name: "Recent coffees" });
  await expect(coffees.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("region", { name: "Your membership", exact: true })).toBeVisible();
  api.refusals.clear();
  await coffees.getByRole("button", { name: "Try again" }).click();
  await expect(coffees).toContainText("Your coffees will appear here.");
});

test("the membership page lists credits page by page, and past memberships", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  api.customer.active = membership();
  api.customer.history = [
    membership(),
    membership({ id: "m-0", status: "EXPIRED", refundEligibleUntil: null, plan: { id: "p", code: "starter", name: "Starter" } }),
  ];
  api.customer.credits = Array.from({ length: 12 }, (_, n) => ({
    id: `c-${n}`,
    subscriptionId: "m-1",
    type: n === 11 ? "ALLOCATION" : "REDEMPTION",
    amount: n === 11 ? 12 : -1,
    balanceAfter: n + 1,
    reason: null,
    createdAt: fromNow(-n),
    redemption:
      n === 11
        ? null
        : {
            id: `r-${n}`,
            redeemedAt: fromNow(-n),
            cafe: { name: "Kaapi Lane", slug: "kaapi-lane" },
            branch: { name: "Indiranagar" },
            beverage: { name: "Mocha" },
          },
  }));
  await page.goto("/membership");
  const credits = page.getByRole("list", { name: "Credit history" });
  await expect(credits.getByRole("listitem")).toHaveCount(10);
  await expect(credits).toContainText("Mocha at Kaapi Lane");
  await expect(credits).toContainText("−1 credit");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(credits).toContainText("Membership started");

  const memberships = page.getByRole("list", { name: "Your memberships" });
  await expect(memberships.getByRole("listitem")).toHaveCount(2);
  await expect(memberships.getByRole("link", { name: "Ask for a refund" })).toHaveCount(1);
});
