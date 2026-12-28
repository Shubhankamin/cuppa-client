import { expect, test } from "@playwright/test";
import { FakeApi } from "./support/fake-api";

test("the browser finds everything it needs to install the app", async ({ page, request, context }) => {
  await page.goto("/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await request.get(href!)).json();
  expect(manifest).toMatchObject({ name: "Cuppa", display: "standalone", start_url: "/home" });
  for (const { src } of manifest.icons) expect((await request.get(src)).headers()["content-type"]).toBe("image/png");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);

  // Chrome's own check.
  const { installabilityErrors } = await (await context.newCDPSession(page)).send("Page.getInstallabilityErrors");
  // Test browsers are incognito, which is never installable.
  expect(installabilityErrors.map(({ errorId }) => errorId).filter((id) => id !== "in-incognito")).toEqual([]);
});

test("without a connection a page explains itself, and nothing private was stored", async ({ page, context }) => {
  await FakeApi.install(context, { signedIn: true });
  await page.goto("/home");
  await expect(page.getByRole("heading", { name: "Hello, Asha" })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.goto("/membership");
  await expect(page.getByRole("heading", { name: "You're offline" })).toBeVisible();
  const cached = await page.evaluate(async () => {
    const urls = [];
    for (const name of await caches.keys()) {
      for (const entry of await (await caches.open(name)).keys()) urls.push(new URL(entry.url).pathname);
    }
    return urls;
  });
  expect(cached).toEqual(["/offline.html"]);

  await context.setOffline(false);
  await page.getByRole("link", { name: "Try again" }).click();
  await expect(page).toHaveURL("/membership");
  await expect(page.getByRole("heading", { level: 1, name: "Membership" })).toBeVisible();
});

test("the account page offers the install prompt once the browser allows it", async ({ page, context }) => {
  await FakeApi.install(context, { signedIn: true });
  await page.goto("/account");
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
  const install = page.getByRole("button", { name: "Install Cuppa" });
  await expect(install).toHaveCount(0);
  await page.evaluate(() => {
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt: async () => {
        document.title = "prompted";
        return { outcome: "accepted" };
      },
    });
    window.dispatchEvent(event);
  });
  await install.click();
  await expect(page).toHaveTitle("prompted");
  await expect(install).toHaveCount(0);
});

test.describe("on an iPhone", () => {
  test.use({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1" });
  test("the account page explains how to add it", async ({ page, context }) => {
    await FakeApi.install(context, { signedIn: true });
    await page.goto("/account");
    await expect(page.getByText("Add to Home Screen")).toBeVisible();
  });
});
