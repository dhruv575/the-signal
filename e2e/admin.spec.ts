// /admin entry points, signed out. (Signed-in flows write to D1, so they are checked by hand against a local
// Worker, never against production.) seo S9/S13, react-design D14, mobile-web M3/M5.
import { expect, test } from "@playwright/test";

test.describe("admin", () => {
  test("signed-out visits to admin pages go to sign in", async ({ page }) => {
    for (const path of ["/admin", "/admin/profile", "/admin/posts", "/admin/people", "/admin/posts/1/preview"]) {
      await page.goto(path);
      await expect(page, path).toHaveURL(/\/admin\/login/);
    }
  });

  test("sign in is labelled, phone-friendly and never indexed", async ({ page, isMobile }) => {
    await page.goto("/admin/login");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    const email = page.getByLabel("Penn email");
    await expect(email).toHaveAttribute("type", "email");
    await expect(email).toHaveAttribute("autocomplete", "username");
    await expect(page.getByLabel("Password")).toHaveAttribute("autocomplete", "current-password");
    for (const field of [email, page.getByLabel("Password"), page.getByRole("button", { name: "Sign in" })]) {
      const box = await field.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
    // 16px on phones so iOS doesn't zoom into the field (mobile-web M3); desktop may be smaller.
    if (isMobile) expect(await email.evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  });

  test("robots.txt keeps /admin out and the sitemap never lists it", async ({ request }) => {
    expect(await (await request.get("/robots.txt")).text()).toMatch(/Disallow: \/admin/);
    expect(await (await request.get("/sitemap.xml")).text()).not.toContain("/admin");
  });
});
