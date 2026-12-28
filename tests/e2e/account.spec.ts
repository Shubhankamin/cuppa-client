import { expect, test } from "@playwright/test";
import { FakeApi } from "./support/fake-api";
import { fromNow, membership, notification, plan, redemption } from "./support/fake-customer";
import type { Payment } from "../../src/types/api";

const payment = (overrides: Partial<Payment> = {}): Payment => ({
  id: "payment-1",
  provider: "MOCK",
  amountPaise: plan.pricePaise,
  currency: "INR",
  status: "SUCCEEDED",
  method: "upi",
  verifiedAt: fromNow(-1),
  createdAt: fromNow(-1),
  subscription: { id: "m-1", status: "ACTIVE", plan: { code: plan.code, name: plan.name } },
  refunds: [],
  ...overrides,
});

test("coffees page by page, with details and no way to reverse one", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  api.customer.redemptions = Array.from({ length: 11 }, (_, n) =>
    redemption(n + 1, n === 0 ? { status: "REVERSED", reversedAt: fromNow(0) } : {}),
  );
  await page.goto("/history");
  const list = page.getByRole("list", { name: "Your coffees" });
  await expect(list.locator("> li")).toHaveCount(10);
  await list.getByText("Filter Kaapi 1", { exact: true }).click();
  await expect(list.getByText("The café reversed this drink.")).toBeVisible();
  await expect(page.getByRole("button", { name: /reverse/i })).toHaveCount(0);
  await page.getByRole("button", { name: "Next" }).click();
  await expect(list).toContainText("Filter Kaapi 11");
});

test("asking for a refund: the API's estimate, a reason, then its progress", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  api.customer.active = membership();
  api.customer.history = [membership()];
  api.customer.payments = [payment()];
  await page.goto("/membership");
  await page.getByRole("link", { name: "Ask for a refund" }).click();
  await expect(page.getByText("Estimated refund today")).toBeVisible();
  await expect(page.getByText("₹874.12")).toBeVisible();

  await page.getByRole("button", { name: "Request refund" }).click();
  await expect(page.getByText("Tell us a little more")).toBeVisible();
  await page.getByLabel("Why would you like a refund?").fill("Moving away");
  await page.getByRole("button", { name: "Request refund" }).click();
  await expect(page.getByText("We've got your request")).toBeVisible();

  await page.getByRole("link", { name: "Follow it in your payments" }).click();
  const list = page.getByRole("list", { name: "Your payments" });
  await expect(list).toContainText("Refund: being reviewed");
  await list.getByText("Monthly, ₹999").click();
  await expect(list.getByRole("region", { name: "Refund" })).toContainText("Moving away");

  await page.goto("/membership/m-1/refund");
  await expect(page.getByText("A refund for this membership is already in progress.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Request refund" })).toHaveCount(0);
});

test("refund results: refused with a reply, and delayed at the provider", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  const refund = { id: "f", amountPaise: 1, reason: null, reviewNote: null, createdAt: fromNow(-1), reviewedAt: null, processedAt: null };
  api.customer.payments = [
    payment({ refunds: [{ ...refund, status: "REJECTED", reviewNote: "The window had ended" }] }),
    payment({ id: "payment-2", refunds: [{ ...refund, status: "FAILED" }] }),
  ];
  await page.goto("/payments");
  const rows = page.getByRole("list", { name: "Your payments" }).locator("> li");
  await rows.nth(0).locator("summary").click();
  await expect(rows.nth(0)).toContainText("The window had ended");
  await rows.nth(1).locator("summary").click();
  await expect(rows.nth(1)).toContainText("still being processed");
  await expect(rows.nth(1)).not.toContainText(/failed/i);
});

test("notifications: unread count, reading one, then all", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  api.customer.notifications = [1, 2, 3].map((n) => notification(n));
  await page.goto("/notifications");
  const bell = (unread: number) => page.getByRole("link", { name: `Notifications, ${unread} unread` });
  await expect(bell(3)).toBeVisible();

  await page.getByRole("button", { name: "Unread", exact: true }).click();
  const list = page.getByRole("list", { name: "Notifications" });
  await list.getByText("Update 1", { exact: true }).click();
  // It stays open to be read, although it no longer counts as unread.
  await expect(list.getByText("The body of update 1.")).toBeVisible();
  await expect(bell(2)).toBeVisible();
  await expect(list.getByText("The body of update 1.")).toBeVisible();

  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(page.getByRole("heading", { name: "You're all caught up" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Notifications", exact: true }).first()).toBeVisible();
});

test("notification settings: some can change, account and payments cannot", async ({ page, context }) => {
  await FakeApi.install(context, { signedIn: true });
  await page.goto("/account/notifications");
  const email = (group: string) => page.getByRole("group", { name: group }).getByRole("checkbox", { name: "Email" });
  await expect(email("Payments")).toBeDisabled();
  await expect(email("Account")).toBeDisabled();
  await expect(page.getByText(/settlement/i)).toHaveCount(0);
  const saved = page.waitForResponse((response) => response.request().method() === "PUT");
  await email("Coffees").uncheck();
  await saved;
  await page.reload();
  await expect(email("Coffees")).not.toBeChecked();
  await expect(email("Membership")).toBeChecked();
});

test("editing the profile updates the greeting", async ({ page, context }) => {
  await FakeApi.install(context, { signedIn: true });
  await page.goto("/account");
  await page.getByLabel("Full name").fill("");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Enter your name")).toBeVisible();
  await page.getByLabel("Full name").fill("Asha Rao");
  await page.getByLabel("What should we call you?").fill("Ash");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved")).toBeVisible();
  await page.goto("/home");
  await expect(page.getByRole("heading", { name: "Hello, Ash", exact: true })).toBeVisible();
});

test("confirming a mobile number", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  await page.goto("/account");
  await page.getByRole("button", { name: "Add number" }).click();
  await page.getByRole("textbox", { name: "Mobile number" }).fill("98765 43210");
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByText("Sent to +919876543210.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Send again in \d+s/ })).toBeDisabled();
  await page.getByLabel("Code").fill("000000");
  await page.getByRole("button", { name: "Confirm number" }).click();
  await expect(page.getByText("That code isn't right. 4 tries left.")).toBeVisible();
  await page.getByLabel("Code").fill("123456");
  await page.getByRole("button", { name: "Confirm number" }).click();
  await expect(page.getByRole("button", { name: "Change number" })).toBeVisible();
  expect(api.user.phoneVerifiedAt).not.toBeNull();
});
