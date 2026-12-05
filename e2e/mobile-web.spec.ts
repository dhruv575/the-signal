// mobile-web M4, M5, M11, M16, M20
import { expect, test } from "@playwright/test";

import { ROUTES } from "./routes";

test.describe("mobile-web", () => {
  test.skip(({ isMobile }) => !isMobile, "phone-only checks");

  test("M4/M11 viewport: cover, resizes-content, zoom allowed", async ({ page }) => {
    await page.goto("/");
    const vp = await page.locator('meta[name="viewport"]').getAttribute("content");
    expect(vp).toContain("viewport-fit=cover");
    expect(vp).toContain("interactive-widget=resizes-content");
    expect(vp).not.toMatch(/maximum-scale|user-scalable=no/);
  });

  test("M16 no horizontal page scroll at 320px and 390px", async ({ page }) => {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 700 });
      for (const path of ROUTES) {
        await page.goto(path);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      }
    }
  });

  test("M5 visible links and buttons are at least 44px tall", async ({ page }) => {
    for (const path of ROUTES) {
      await page.goto(path);
      const small = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("header a, header button, main a, main button")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            const inProse = el.closest(".prose");
            return r.width > 0 && r.height > 0 && !inProse && getComputedStyle(el).visibility !== "hidden" && r.height < 43.5;
          })
          .map(
            (el) =>
              `${el.tagName} "${(el.textContent ?? el.getAttribute("aria-label") ?? "").trim().slice(0, 30)}" ${Math.round(el.getBoundingClientRect().height)}px`,
          ),
      );
      expect(small, `${path} small targets`).toEqual([]);
    }
  });

  test("M20 document height is static while scrolling to the end", async ({ page }) => {
    for (const path of ["/", "/antiresume", "/throughmyeyes"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const before = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < before; y += 600) {
        await page.evaluate((top) => window.scrollTo(0, top), y);
        await page.waitForTimeout(30);
      }
      const after = await page.evaluate(() => document.documentElement.scrollHeight);
      expect(Math.abs(after - before), `${path} height changed while scrolling`).toBeLessThanOrEqual(1);
    }
  });

  test("M9 the menu opens, locks scroll, and closes on Escape and link tap", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.getByRole("navigation", { name: "Menu" });
    await expect(menu.getByRole("link", { name: "Anti-Resume" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
    await page.getByRole("button", { name: "Open menu" }).click();
    await menu.getByRole("link", { name: "About" }).click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
  });
});
