// The interactive pieces: filters (web-responsiveness R22), dialogs (mobile-web M9), the photo viewer, navigation.
import { expect, test } from "@playwright/test";

test("R22 Anti-Resume filters locally: no request, URL updates, counts stay", async ({ page }) => {
  await page.goto("/antiresume");
  const cards = page.locator("main ul li a[href^='/antiresume/']");
  const all = await cards.count();
  const requests: string[] = [];
  page.on("request", (r) => {
    // Link prefetches (?_rsc=) are expected; a filter must not fetch data.
    if ((r.resourceType() === "fetch" || r.resourceType() === "xhr") && !r.url().includes("_rsc=")) requests.push(r.url());
  });
  await page.getByRole("button", { name: /^Professors/ }).click();
  await expect(page).toHaveURL(/\?class=professors$/);
  const profs = await cards.count();
  expect(profs).toBeGreaterThan(0);
  expect(profs).toBeLessThan(all);
  await expect(page.getByRole("button", { name: /^Professors/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /^Everyone/ }).click();
  await expect(cards).toHaveCount(all);
  expect(requests).toEqual([]);
});

test("a shared ?class= link opens filtered", async ({ page }) => {
  await page.goto("/antiresume?class=professors");
  await expect(page.getByRole("button", { name: /^Professors/ })).toHaveAttribute("aria-pressed", "true");
});

test("a person card opens their page and Back returns", async ({ page }) => {
  await page.goto("/antiresume?class=professors");
  await page.getByRole("link", { name: /Britta Glennon/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Britta Glennon" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Advice" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/antiresume/);
});

// Notes overlap by design; the last one in the DOM is on top.
test("M9 a confession opens in a dialog and closes with Escape", async ({ page }) => {
  await page.goto("/confessions");
  await page
    .getByRole("button", { name: /^Read confession/ })
    .last()
    .click();
  const dialog = page.getByRole("dialog", { name: "Confession" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("the photo viewer advances and switches cameras", async ({ page }) => {
  await page.goto("/throughmyeyes");
  await expect(page.getByText(/^Frame 1 of \d+$/)).toBeVisible();
  await page.getByRole("button", { name: "Next photo" }).click();
  await expect(page.getByText(/^Frame 2 of \d+$/)).toBeVisible();
  await page.getByRole("button", { name: /^Camera 3/ }).click();
  await expect(page.getByText(/^Frame 1 of 27$/)).toBeVisible();
});
