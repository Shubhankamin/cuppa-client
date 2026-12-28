import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

/**
 * The real backend, which a fake cannot stand in for: CORS, the HttpOnly cookie and token
 * rotation. It creates accounts, so use only a disposable database
 * (cuppa-backend/docs/demo-data.md). See README.md, "Tests against the real backend".
 */
const log = process.env.E2E_LIVE_API_LOG;
// In order: each test reads the latest email from the same log.
test.describe.configure({ mode: "default" });
test.skip(!log, "set E2E_LIVE_API_LOG to the log file of a disposable backend");
test.beforeEach(({}, info) => test.skip(info.project.name !== "phone", "once is enough"));

/** The latest emailed link of a kind. In development the backend writes emails to its log. */
async function emailedLink(page: string, after = 0): Promise<{ path: string; end: number }> {
  let found: { path: string; end: number } | undefined;
  await expect(async () => {
    const text = await readFile(log!, "utf8");
    const match = [...text.matchAll(new RegExp(`${page}\\?token=[A-Za-z0-9_-]{43}`, "g"))].at(-1);
    expect(match && match.index >= after).toBe(true);
    found = { path: match![0], end: match!.index + 1 };
  }).toPass({ timeout: 10_000 });
  return found!;
}

const home = (page: Page) => page.getByRole("heading", { level: 1, name: "Hello, Live" });

test("an account from registration to password reset", async ({ page, context }) => {
  const email = `client-e2e-${Date.now()}@example.test`;
  const logSize = (await readFile(log!, "utf8")).length;

  await page.goto("/register");
  await page.getByLabel("Full name").fill("Live Test");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("first-password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(home(page)).toBeVisible();
  const notice = page.getByRole("region", { name: "Confirm your email" });
  await expect(notice).toContainText(email);

  const cookie = (await context.cookies("http://localhost:4000/api/v1/auth")).find((c) => c.name === "cuppa_refresh");
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Strict" });

  // Signing up has just sent a link, so the API asks for a pause.
  await notice.getByRole("button", { name: "Send link again" }).click();
  await expect(notice.getByRole("button", { name: /Send again in \d+s/ })).toBeDisabled();

  const verification = await emailedLink("verify-email", logSize);
  await page.goto(`/${verification.path}`);
  await expect(page.getByRole("heading", { name: "Email confirmed" })).toBeVisible();
  await page.goto("/home");
  await expect(home(page)).toBeVisible();
  await expect(notice).toBeHidden();

  // The link works once.
  await page.goto(`/${verification.path}`);
  await expect(page.getByRole("heading", { name: "Your email is already confirmed" })).toBeVisible();

  // Real rotation: overlapping refreshes would end the session.
  const tabs = [page, await context.newPage(), await context.newPage()];
  for (let round = 0; round < 3; round++) {
    await Promise.all(tabs.map((tab) => tab.goto("/home")));
    for (const tab of tabs) await expect(home(tab)).toBeVisible();
  }

  await page.goto("/account/security");
  await page.getByLabel("Current password").fill("not-the-password");
  await page.getByLabel("New password").fill("second-password");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("That isn't your current password")).toBeVisible();
  await page.getByLabel("Current password").fill("first-password");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed")).toBeVisible();

  await page.getByRole("button", { name: "Log out of all devices" }).click();
  await expect(page).toHaveURL("/");
  await expect(tabs[1]!).toHaveURL(/\/login/);

  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  const reset = await emailedLink("reset-password", logSize);
  await page.goto(`/${reset.path}`);
  await page.getByLabel("New password").fill("third-password");
  await page.getByRole("button", { name: "Save password" }).click();
  await page.getByRole("link", { name: "Log in" }).click();

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("second-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("That email or password isn't right.")).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill("third-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(home(page)).toBeVisible();
});

/** Signs up in the browser and confirms the email. */
async function newCustomer(page: Page) {
  const logSize = (await readFile(log!, "utf8")).length;
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Live Test");
  await page.getByLabel("Email").fill(`client-e2e-${Date.now()}@example.test`);
  await page.getByLabel("Password", { exact: true }).fill("first-password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(home(page)).toBeVisible();
  await page.goto(`/${(await emailedLink("verify-email", logSize)).path}`);
  await expect(page.getByRole("heading", { name: "Email confirmed" })).toBeVisible();
}

async function buy(page: Page, plan: string, payment: "Pay successfully" | "Make the payment fail") {
  await page.goto("/plans");
  await page.getByRole("link", { name: `Choose ${plan}` }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await payNow(page, payment);
}

async function payNow(page: Page, payment: "Pay successfully" | "Make the payment fail") {
  await page.getByRole("checkbox", { name: /I've read the refund terms/ }).check();
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await page.getByRole("button", { name: payment }).click();
}

test("a membership from purchase onwards", async ({ page }) => {
  test.setTimeout(90_000);
  await newCustomer(page);

  await buy(page, "Starter", "Make the payment fail");
  await expect(page.getByText("That payment didn't go through")).toBeVisible();
  await expect(page.getByText(/First Membership Guarantee: within \d+ days/)).toBeVisible();
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await page.getByRole("button", { name: "Pay successfully" }).click();
  await expect(page.getByRole("heading", { name: "Your membership is active" })).toBeVisible();
  await expect(page.getByText("4 credits", { exact: true })).toBeVisible();

  // A real code, replaced by a second screen, then cancelled.
  await page.goto("/redeem");
  await page.getByRole("button", { name: "Show my code" }).click();
  await expect(page.getByRole("img", { name: "Your QR code" })).toBeVisible();
  const other = await page.context().newPage();
  await other.goto("/redeem");
  await other.getByRole("button", { name: "Show my code" }).click();
  await expect(other.getByRole("img", { name: "Your QR code" })).toBeVisible();
  await page.bringToFront();
  await expect(page.getByRole("heading", { name: "This code was replaced" })).toBeVisible();
  await other.getByRole("button", { name: "Cancel this code" }).click();
  await expect(other.getByRole("button", { name: "Show my code" })).toBeVisible();
  await other.close();

  // The next one waits, without a refund guarantee.
  await page.goto("/plans");
  await page.getByRole("link", { name: "Choose Monthly" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("This membership is not refundable.")).toBeVisible();
  await payNow(page, "Pay successfully");
  await expect(page.getByRole("heading", { name: "Your next membership is waiting" })).toBeVisible();

  // What happened is in every list.
  await page.goto("/membership");
  await expect(page.getByRole("list", { name: "Credit history" })).toContainText("+4 credits");
  await expect(page.getByRole("list", { name: "Your memberships" }).getByRole("listitem")).toHaveCount(2);
  await page.goto("/notifications");
  await page.getByText("Your Starter membership is active").click();
  await expect(page.getByRole("link", { name: "See your membership" })).toBeVisible();

  // Nothing used yet, so the whole price comes back.
  await page.goto("/membership");
  await page.getByRole("link", { name: "Ask for a refund" }).click();
  await expect(page.getByText("₹499", { exact: true })).toBeVisible();
  await page.getByLabel("Why would you like a refund?").fill("Live test");
  await page.getByRole("button", { name: "Request refund" }).click();
  await expect(page.getByText("We've got your request")).toBeVisible();
  await page.getByRole("link", { name: "Follow it in your payments" }).click();
  await expect(page.getByRole("list", { name: "Your payments" })).toContainText("Refund: being reviewed");

  await page.goto("/account/notifications");
  const coffees = page.getByRole("group", { name: "Coffees" }).getByRole("checkbox", { name: "Email" });
  const saved = page.waitForResponse((response) => response.request().method() === "PUT");
  await coffees.uncheck();
  await saved;
  await page.reload();
  await expect(coffees).not.toBeChecked();

  await page.goto("/account");
  await page.getByLabel("What should we call you?").fill("Liv");
  await page.getByLabel("Date of birth").fill("1995-04-03");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved")).toBeVisible();
  const logSize = (await readFile(log!, "utf8")).length;
  await page.getByRole("button", { name: "Add number" }).click();
  await page.getByRole("textbox", { name: "Mobile number" }).fill(`9${String(Date.now()).slice(-9)}`);
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByLabel("Code")).toBeVisible();
  const sms = (await readFile(log!, "utf8")).slice(logSize);
  const code = /\b(\d{6})\b[^\n]*Cuppa|Cuppa[^\n]*?\b(\d{6})\b/.exec(sms);
  await page.getByLabel("Code").fill(code?.[1] ?? code?.[2] ?? "");
  await page.getByRole("button", { name: "Confirm number" }).click();
  await expect(page.getByRole("button", { name: "Change number" })).toBeVisible();
});

test("leaving a page while its session refreshes does not log the customer out", async ({ page }) => {
  await newCustomer(page);
  for (let round = 0; round < 6; round++) {
    // Leave just after a refresh goes out, then reload again while its answer is on the way.
    const refresh = page.waitForRequest((request) => request.method() === "POST" && request.url().endsWith("/auth/refresh"));
    await page.goto("/membership", { waitUntil: "commit" });
    await refresh;
    await page.waitForTimeout(round * 5);
    await page.goto("/home", { waitUntil: "commit" });
    await page.waitForTimeout(50);
  }
  await page.goto("/home");
  await expect(home(page)).toBeVisible();
});

test("a code scanned by a real barista", async ({ page, playwright }) => {
  const password = process.env.E2E_LIVE_PASSWORD;
  test.skip(!password, "set E2E_LIVE_PASSWORD to the demo accounts' password");
  await newCustomer(page);
  await buy(page, "Starter", "Pay successfully");
  await expect(page.getByRole("heading", { name: "Your membership is active" })).toBeVisible();

  await page.goto("/redeem");
  const issued = page.waitForResponse((r) => r.url().endsWith("/redemptions/tokens") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Show my code" }).click();
  const { data: code } = await (await issued).json();

  const api = await playwright.request.newContext({ baseURL: "http://localhost:4000/api/v1/" });
  const login = await api.post("auth/login", {
    data: { email: "owner.kaapilane@example.test", password, client: "web" },
  });
  const { data: staff } = await login.json();
  const { data: cafe } = await (await api.get("merchants/cafes/kaapi-lane")).json();
  const drink = cafe.menu.find((item: { creditCost: number }) => item.creditCost === 1);
  const scan = await api.post("redemptions/redeem", {
    headers: { Authorization: `Bearer ${staff.accessToken}` },
    data: { token: code.token, beverageId: drink.id, branchId: cafe.branches[0].id },
  });
  expect(scan.ok()).toBe(true);
  await expect(page.getByRole("heading", { name: `Enjoy your ${drink.name}` })).toBeVisible();
  await expect(page.getByText("1 credit used, 3 left")).toBeVisible();
});
