import { expect, test, type Page } from "@playwright/test";
import { customer, FakeApi, PASSWORD } from "./support/fake-api";

const TOKEN = "t".repeat(43);

async function logIn(page: Page, password = PASSWORD) {
  await page.getByLabel("Email").fill(customer.email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });

test("a guest is sent to log in, and back to the page they wanted", async ({ page, context }) => {
  await FakeApi.install(context);
  await page.goto("/account/security");
  await expect(page).toHaveURL("/login?next=%2Faccount%2Fsecurity");
  await logIn(page, "wrong");
  await expect(page.getByText("That email or password isn't right.")).toBeVisible();
  await logIn(page);
  await expect(page).toHaveURL("/account/security");
  await expect(heading(page, "Password and security")).toBeVisible();
});

test("a login link cannot send people to another site", async ({ page, context }) => {
  await FakeApi.install(context);
  await page.goto("/login?next=//evil.example/steal");
  await logIn(page);
  await expect(page).toHaveURL("/home");
});

test("no token is ever stored, and the typed password does not stay in the page", async ({ page, context }) => {
  await FakeApi.install(context);
  await page.goto("/login");
  await logIn(page);
  await expect(page).toHaveURL("/home");
  const left = await page.evaluate(() => ({
    stored: JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]),
    inputs: [...document.querySelectorAll("input")].map((input) => input.value).join(""),
  }));
  expect(left.stored).not.toContain("test-access-token");
  expect(left.stored).toContain("cuppa.has-session");
  expect(left.inputs).not.toContain(PASSWORD);
});

test("guests on public pages do not use up the login limit", async ({ page, context }) => {
  const api = await FakeApi.install(context);
  await page.goto("/");
  await page.reload();
  await expect(page.getByRole("link", { name: "Join Cuppa" })).toBeVisible();
  expect(api.countOf("/auth/refresh")).toBe(0);
});

test("a returning customer stays logged in on public pages", async ({ page, context }) => {
  await FakeApi.install(context, { signedIn: true });
  await page.goto("/");
  await expect(page.getByRole("link", { name: "My Cuppa" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Join Cuppa" })).toBeHidden();
});

test("tabs opened together refresh one at a time", async ({ context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  const pages = await Promise.all([context.newPage(), context.newPage(), context.newPage()]);
  await Promise.all(pages.map((page) => page.goto("/home")));
  for (const page of pages) await expect(heading(page, "Hello, Asha")).toBeVisible();
  expect(api.reuseDetected).toBe(false);
});

test("logging out ends every tab", async ({ page, context }) => {
  await FakeApi.install(context, { signedIn: true });
  const other = await context.newPage();
  await other.goto("/home");
  await expect(heading(other, "Hello, Asha")).toBeVisible();
  await page.goto("/account");
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("link", { name: "Join Cuppa" })).toBeVisible();
  await expect(other).toHaveURL(/\/login/);
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login/);
});

test("a café or admin account is refused, with a way out", async ({ page, context }) => {
  await FakeApi.install(context, { signedIn: true, user: { ...customer, roles: ["MERCHANT_OWNER"] } });
  await page.goto("/home");
  await expect(page.getByRole("heading", { name: "This isn't a customer account" })).toBeVisible();
  await expect(heading(page, "Hello, Asha")).toBeHidden();
  await page.getByRole("button", { name: "Log out and use another account" }).click();
  await expect(page.getByRole("link", { name: "Join Cuppa" })).toBeVisible();
});

test("a rate limit is not mistaken for being logged out", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  api.refusals.set("/auth/refresh", { status: 429, code: "RATE_LIMITED" });
  await page.goto("/home");
  await expect(page.getByText("We couldn't check your login")).toBeVisible();
  api.refusals.clear();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(heading(page, "Hello, Asha")).toBeVisible();
});

test("registration checks the form, shows API errors, then asks to confirm the email", async ({ page, context }) => {
  const api = await FakeApi.install(context);
  await page.goto("/register");
  const submit = page.getByRole("button", { name: "Create account" });
  await submit.click();
  await expect(page.getByText("Enter your name")).toBeVisible();
  expect(api.countOf("/auth/register")).toBe(0);

  await page.getByLabel("Full name").fill("Ravi K");
  await page.getByLabel("Email").fill("ravi@example.test");
  await page.getByLabel("Password", { exact: true }).fill("long-enough");
  api.refusals.set("/auth/register", { status: 409, code: "CONFLICT" });
  await submit.click();
  await expect(page.getByLabel("Email")).toHaveAccessibleDescription(/already exists/);

  api.refusals.set("/auth/register", {
    status: 400,
    code: "VALIDATION_ERROR",
    errors: [{ field: "fullName", message: "Name not accepted" }],
  });
  await submit.click();
  await expect(page.getByLabel("Full name")).toHaveAccessibleDescription("Name not accepted");

  api.refusals.clear();
  await submit.click();
  await expect(page).toHaveURL("/home");
  await expect(page.getByRole("region", { name: "Confirm your email" })).toContainText("ravi@example.test");
});

test("resending the confirmation waits as long as the API asks", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true, user: { ...customer, emailVerifiedAt: null } });
  api.refusals.set("/auth/email/resend", {
    status: 429,
    code: "TRY_AGAIN_LATER",
    errors: [{ field: "retryAfterSeconds", message: "42" }],
  });
  await page.goto("/home");
  await page.getByRole("button", { name: "Send link again" }).click();
  await expect(page.getByRole("button", { name: /Send again in (42|41|40)s/ })).toBeDisabled();
});

test("the email link confirms once, hides its token, and updates the other tab", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true, user: { ...customer, emailVerifiedAt: null } });
  const home = await context.newPage();
  await home.goto("/home");
  const notice = home.getByRole("region", { name: "Confirm your email" });
  await expect(notice).toBeVisible();

  await page.goto(`/verify-email?token=${TOKEN}`);
  await expect(heading(page, "Email confirmed")).toBeVisible();
  await expect(page).toHaveURL("/verify-email");
  expect(api.calls.filter((call) => call.path === "/auth/email/verify")).toEqual([
    { path: "/auth/email/verify", body: { token: TOKEN } },
  ]);
  await expect(notice).toBeHidden();
});

test("a used confirmation link offers a new one", async ({ page, context }) => {
  const api = await FakeApi.install(context);
  api.refusals.set("/auth/email/verify", { status: 400, code: "INVALID_LINK" });
  await page.goto(`/verify-email?token=${TOKEN}`);
  await expect(heading(page, "This link doesn't work")).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
});

test("a forgotten password can be reset, which logs this browser out", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(customer.email);
  await page.getByRole("button", { name: "Send link" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Check your email" })).toContainText("If asha@example.test has");

  await page.goto(`/reset-password?token=${TOKEN}`);
  await expect(page).toHaveURL("/reset-password");
  await page.getByLabel("New password").fill("a-new-password");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(heading(page, "Password changed")).toBeVisible();
  expect(api.calls.at(-1)?.body).toEqual({ token: TOKEN, newPassword: "a-new-password" });
  await page.getByRole("link", { name: "Log in" }).click();
  await expect(heading(page, "Welcome back")).toBeVisible();
});

test("an expired reset link leads to a new one", async ({ page, context }) => {
  const api = await FakeApi.install(context);
  api.refusals.set("/auth/password/reset", { status: 400, code: "LINK_EXPIRED" });
  await page.goto(`/reset-password?token=${TOKEN}`);
  await page.getByLabel("New password").fill("a-new-password");
  await page.getByRole("button", { name: "Save password" }).click();
  await page.getByRole("link", { name: "Get a new link" }).click();
  await expect(heading(page, "Forgot your password?")).toBeVisible();
});

test("a wrong current password is an error on the field, not a logout", async ({ page, context }) => {
  const api = await FakeApi.install(context, { signedIn: true });
  await page.goto("/account/security");
  await page.getByLabel("Current password").fill("wrong");
  await page.getByLabel("New password").fill("a-new-password");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByLabel("Current password")).toHaveAccessibleDescription("That isn't your current password");
  expect(api.countOf("/auth/change-password")).toBe(1);

  await page.getByLabel("Current password").fill(PASSWORD);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed")).toBeVisible();
  await expect(page.getByLabel("Current password")).toHaveValue("");
});
