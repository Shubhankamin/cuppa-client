import { expect, test } from "@playwright/test";
import { FakeApi } from "./support/fake-api";

test("the homepage loads without errors or sideways scrolling", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page).toHaveTitle(/Cuppa/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("One membership.");
  await expect(page.getByRole("link", { name: "Join Cuppa" })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  expect(errors).toEqual([]);
});

test("public navigation suits the screen", async ({ page }) => {
  await page.goto("/");
  const menuButton = page.getByRole("button", { name: "Open menu" });
  if ((page.viewportSize()?.width ?? 0) >= 768) {
    await expect(menuButton).toBeHidden();
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
    return;
  }
  await menuButton.click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu.getByRole("link", { name: "Log in" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(menuButton).toBeFocused();
});

test("the signed-in layout has one main navigation, marking the current page", async ({ page, context }) => {
  await FakeApi.install(context, { signedIn: true });
  await page.goto("/home");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav).toHaveCount(1);
  await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
});

test("an unknown page answers 404 with a way back", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "Go to the homepage" })).toBeVisible();
});
