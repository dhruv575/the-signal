#!/usr/bin/env bun
/**
 * The default share card and share video, captured from the real front cover (seo S16).
 *   bun scripts/make-og.ts [baseUrl]     default http://localhost:3000 (run the site first)
 * Writes public/og.jpg (1200x630) and public/og.mp4 (1200x630, ~4s: the stickers slapping onto the cover).
 * Needs ffmpeg on PATH for the video.
 */
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { chromium, type Page } from "playwright";
import sharp from "sharp";

const base = process.argv.find((a) => a.startsWith("http")) ?? "http://localhost:3000";
const PUBLIC = join(import.meta.dir, "..", "public");
const SIZE = { width: 1200, height: 630 };
// Only the cover: no header, no dev overlay, the cover filling the frame.
const CSS = `
  header, nextjs-portal { display: none !important; }
  section[aria-labelledby="hero-title"] { margin-top: 0 !important; }
  section[aria-labelledby="hero-title"] .shell { min-height: 660px !important; padding-top: 24px !important; }
`;

async function open(page: Page) {
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.addStyleTag({ content: CSS });
}

const browser = await chromium.launch();

// Still: everything landed.
const still = await browser.newPage({ viewport: SIZE, colorScheme: "light", deviceScaleFactor: 2 });
await open(still);
await still.waitForTimeout(2000);
const png = await still.screenshot({ clip: { x: 0, y: 0, ...SIZE } });
await sharp(png).resize(SIZE.width, SIZE.height).jpeg({ quality: 86, mozjpeg: true }).toFile(join(PUBLIC, "og.jpg"));
await still.close();

// Video: the style goes in before first paint so the stickers' slap-on is recorded.
const dir = mkdtempSync(join(tmpdir(), "og-video-"));
const ctx = await browser.newContext({ viewport: SIZE, colorScheme: "light", recordVideo: { dir, size: SIZE } });
await ctx.addInitScript((css) => {
  document.addEventListener("DOMContentLoaded", () => {
    const s = document.createElement("style");
    s.textContent = css;
    document.head.append(s);
  });
}, CSS);
const page = await ctx.newPage();
const started = Date.now();
await page.goto(base + "/", { waitUntil: "domcontentloaded" });
const loadedAt = (Date.now() - started) / 1000;
await page.waitForTimeout(4500);
await ctx.close();
await browser.close();

const webm = join(
  dir,
  readdirSync(dir).find((f) => f.endsWith(".webm"))!,
);
const ff = Bun.spawnSync([
  "ffmpeg",
  "-loglevel",
  "error",
  "-y",
  "-ss",
  String(loadedAt + 0.25),
  "-i",
  webm,
  "-t",
  "4",
  "-an",
  "-c:v",
  "libx264",
  "-pix_fmt",
  "yuv420p",
  "-crf",
  "26",
  "-movflags",
  "+faststart",
  join(PUBLIC, "og.mp4"),
]);
rmSync(dir, { recursive: true, force: true });
if (ff.exitCode !== 0) throw new Error(`ffmpeg failed: ${ff.stderr.toString()}`);
console.log("wrote public/og.jpg and public/og.mp4");
