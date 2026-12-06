// seo S1, S2, S3, S6, S8, S11, S13, S14, S15
import { expect, test } from "@playwright/test";

import { ROUTES } from "./routes";

test.describe("seo", () => {
  test.skip(({ isMobile }) => isMobile, "head tags are viewport-independent; run once on desktop");

  test("S1/S2/S3/S6 every route has unique title, bounded description, one h1 and a canonical matching og:url", async ({ page }) => {
    const titles = new Set<string>();
    for (const path of ROUTES) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
      const title = await page.title();
      expect(titles.has(title), `duplicate title "${title}" on ${path}`).toBe(false);
      titles.add(title);
      const desc = await page.locator('meta[name="description"]').getAttribute("content");
      expect(desc?.length ?? 0, `${path} description length`).toBeGreaterThanOrEqual(50);
      expect(desc?.length ?? 0, `${path} description length`).toBeLessThanOrEqual(160);
      await expect(page.locator("h1"), `${path} has exactly one h1`).toHaveCount(1);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      expect(canonical, `${path} canonical`).toMatch(/^https:\/\//);
      expect(await page.locator('meta[property="og:url"]').getAttribute("content")).toBe(canonical);
      expect(await page.locator('meta[property="og:image"]').count(), `${path} og:image`).toBeGreaterThan(0);
    }
  });

  test("S8 unknown entities and paths are real 404s with noindex", async ({ request, page }) => {
    for (const path of ["/antiresume/not-a-person", "/articles/not-an-article", "/projects/not-a-project", "/no-such-page"]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(404);
    }
    await page.goto("/antiresume/not-a-person");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("S15 profiles carry ProfilePage and breadcrumb JSON-LD", async ({ page }) => {
    await page.goto("/antiresume/britta-glennon");
    const types = await page.locator('script[type="application/ld+json"]').evaluateAll((els) => els.map((e) => JSON.parse(e.textContent ?? "{}")["@type"]));
    expect(types).toEqual(expect.arrayContaining(["Organization", "ProfilePage", "BreadcrumbList"]));
  });

  test("S11/S13/S14 sitemap, robots and llms.txt", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toMatch(/Sitemap: https:\/\//);
    expect(robots).toMatch(/Disallow: \/api\//);
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/antiresume/britta-glennon</loc>");
    expect(sitemap).not.toContain("/articles/test-blog");
    expect((await request.get("/llms.txt")).status()).toBe(200);
  });
});
