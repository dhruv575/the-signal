#!/usr/bin/env bun
/**
 * Screenshots of every public route at phone (390x664, dark) and desktop (1280x800, light) (ui U29).
 *   bun scripts/shots.ts [baseUrl] [--full]      default http://localhost:3000, writes docs/design/<route>-<size>.png
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "@playwright/test";

const base = process.argv.find((a) => a.startsWith("http")) ?? "http://localhost:3000";
const full = process.argv.includes("--full");
const ROUTES = [
  "/",
  "/projects",
  "/antiresume",
  "/antiresume/britta-glennon",
  "/antiresume/zoe-patterson",
  "/confessions",
  "/throughmyeyes",
  "/team",
  "/about",
  "/articles",
  "/articles/write",
  "/nope",
];
const SIZES = [
  { name: "phone-dark", viewport: { width: 390, height: 664 }, scheme: "dark" as const, mobile: true },
  { name: "desktop-light", viewport: { width: 1280, height: 800 }, scheme: "light" as const, mobile: false },
];
const out = join(import.meta.dir, "..", "docs", "design");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
for (const s of SIZES) {
  const ctx = await browser.newContext({
    viewport: s.viewport,
    colorScheme: s.scheme,
    isMobile: s.mobile,
    hasTouch: s.mobile,
    deviceScaleFactor: s.mobile ? 2 : 1,
    // Scroll-driven entrances would leave below-the-fold pieces mid-animation in a still; show them settled.
    reducedMotion: "reduce",
  });
  const page = await ctx.newPage();
  for (const r of ROUTES) {
    await page.goto(base + r, { waitUntil: "networkidle" });
    if (full) {
      // Walk the page so lazy images load before the capture.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 500) {
          scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 80));
        }
        scrollTo(0, 0);
      });
      await page.waitForLoadState("networkidle");
    }
    const slug = r === "/" ? "home" : r.slice(1).replaceAll("/", "_");
    await page.screenshot({ path: join(out, `${slug}-${s.name}.png`), fullPage: full });
  }
  await ctx.close();
}
await browser.close();
console.log(`screenshots in ${out}`);
