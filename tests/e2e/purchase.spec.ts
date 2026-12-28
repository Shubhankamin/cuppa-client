import { expect, test, type Page } from "@playwright/test";
import { FakeApi, customer } from "./support/fake-api";
import { TERMS, fromNow, membership, plan } from "./support/fake-customer";

const checkout = `/checkout/${plan.id}`;

async function openReview(page: Page) {
  await page.goto(checkout);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Review and pay" })).toBeVisible();
}

async function pay(page: Page, choice: "Pay successfully" | "Make the payment fail") {
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await page.getByRole("dialog", { name: "Test payment" }).getByRole("button", { name: choice }).click();
}

const accept = (page: Page) => page.getByRole("checkbox", { name: /I've read the refund terms/ }).check();

test("buying a first membership, with its terms accepted before paying", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  await openReview(page);
  await expect(page.getByText(TERMS)).toBeVisible();

  await page.getByRole("button", { name: "Pay ₹999" }).click();
  await expect(page.getByText("Please confirm this before you pay.")).toBeVisible();
  expect(api.countOf("/payments/mock/checkout")).toBe(0);

  await accept(page);
  await pay(page, "Pay successfully");
  await expect(page.getByRole("heading", { name: "Your membership is active" })).toBeFocused();
  await expect(page.getByText("8 credits", { exact: true })).toBeVisible();
  expect(api.customer.orderCount).toBe(1);
});

test("someone new is asked to log in, then returns to the same plan", async ({ page, context }) => {
  await FakeApi.install(context);
  await page.goto(checkout);
  await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(checkout)}`));
});

test("a failed payment is tried again on the same order, even after a reload", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  await openReview(page);
  await accept(page);
  await pay(page, "Make the payment fail");
  await expect(page.getByText("That payment didn't go through")).toBeVisible();

  await openReview(page);
  await expect(page.getByText("That payment didn't go through")).toBeVisible();
  await accept(page);
  await pay(page, "Pay successfully");
  await expect(page.getByRole("heading", { name: "Your membership is active" })).toBeVisible();
  expect(api.customer.orderCount).toBe(1);
});

test("an unconfirmed payment is checked, never paid twice", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  await openReview(page);
  await accept(page);
  api.refusals.set("/payments/verify", { status: 502, code: "PAYMENT_GATEWAY_ERROR" });
  await pay(page, "Pay successfully");
  const unconfirmed = page.getByRole("heading", { name: "We need to check your payment" });
  await expect(unconfirmed).toBeVisible();

  await page.reload();
  await expect(unconfirmed).toBeVisible();
  await expect(page.getByRole("button", { name: /^Pay/ })).toHaveCount(0);
  api.refusals.clear();
  await page.getByRole("button", { name: "Check payment" }).click();
  await expect(page.getByRole("heading", { name: "Your membership is active" })).toBeVisible();
  expect(api.countOf("/payments/mock/checkout")).toBe(1);
});

for (const paid of [true, false]) {
  test(`a pending payment that ${paid ? "succeeds" : "fails"} is shown once the API knows`, async ({ page, context }) => {
    const api = await FakeApi.install(context, { signedIn: true });
    api.customer.nextOutcome = "pending";
    await openReview(page);
    await accept(page);
    await pay(page, "Pay successfully");
    await expect(page.getByRole("heading", { name: "Confirming your payment" })).toBeVisible();
    await expect(page.getByText("Your membership is active")).toHaveCount(0);

    api.customer.nextOutcome = null;
    api.customer.decidePending(paid);
    if (paid) await expect(page.getByRole("heading", { name: "Your membership is active" })).toBeVisible();
    else await expect(page.getByText("That payment didn't go through")).toBeVisible();
  });
}

test("with a membership in use the next one waits", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  api.customer.active = membership();
  await page.goto(checkout);
  await expect(page.getByText("This one starts when it ends.")).toBeVisible();
  await openReview(page);
  await accept(page);
  await pay(page, "Pay successfully");
  await expect(page.getByRole("heading", { name: "Your next membership is waiting" })).toBeVisible();
});

test("a payment for a third membership is explained as refunded", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  api.customer.active = membership();
  await openReview(page);
  api.customer.scheduled = membership({ id: "m-2", status: "SCHEDULED", startsAt: fromNow(29) });
  await accept(page);
  await pay(page, "Pay successfully");
  await expect(page.getByRole("heading", { name: "We're refunding this payment" })).toBeVisible();
});

test("a second waiting membership cannot be bought", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  api.customer.active = membership();
  api.customer.scheduled = membership({ id: "m-2", status: "SCHEDULED", startsAt: fromNow(29) });
  await page.goto(checkout);
  await expect(page.getByRole("heading", { name: "You already have a membership waiting" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue" })).toHaveCount(0);
});

test("the email must be confirmed first", async ({ page, context }) => {
  await FakeApi.install(context, { signedIn: true, user: { ...customer, emailVerifiedAt: null } });
  await page.goto(checkout);
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
});

test("closing the payment window charges nothing and keeps the order", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  await openReview(page);
  await accept(page);
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /^Pay ₹/ })).toBeEnabled();
  expect(api.countOf("/payments/mock/checkout")).toBe(0);
});
