#!/usr/bin/env bun
/**
 * The default share card and share video, captured from the real front cover (seo S16).
 *   bun scripts/make-og.ts [baseUrl]     default http://localhost:3000 (run the site first)
 * Writes public/og.jpg (1200x630) and public/og.mp4 (1200x630, 2.7s seamless loop of the cover letters twitching).
 * Needs ffmpeg on PATH for the video.
 */
import { mkdtempSync, rmSync } from "node:fs";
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

// Video: a seamless loop. Every animation is paused and stepped by hand: the stickers stay landed and only the
// cover letters twitch. Their boil cycle is 0.9s, so 3 cycles at 30fps (81 frames) end exactly where they began.
const FPS = 30;
const CYCLE = 0.9;
const FRAMES = Math.round(3 * CYCLE * FPS);
const dir = mkdtempSync(join(tmpdir(), "og-video-"));
const page = await browser.newPage({ viewport: SIZE, colorScheme: "light", deviceScaleFactor: 1 });
await open(page);
await page.waitForTimeout(2500);
for (let k = 0; k < FRAMES; k++) {
  // A large base time settles every finite animation (the sticker slap) and keeps the infinite ones in phase.
  await page.evaluate(
    (ms) => {
      for (const a of document.getAnimations()) {
        // Scroll-driven ones (the desk texture) have no clock; at the top of the page they are already still.
        if (!(a.timeline instanceof DocumentTimeline)) continue;
        a.pause();
        a.currentTime = ms;
      }
    },
    90_000 + (k * 1000) / FPS,
  );
  await page.screenshot({ path: join(dir, `f${String(k).padStart(3, "0")}.png`), clip: { x: 0, y: 0, ...SIZE } });
}
await browser.close();

const ff = Bun.spawnSync([
  "ffmpeg",
  "-loglevel",
  "error",
  "-y",
  "-framerate",
  String(FPS),
  "-i",
  join(dir, "f%03d.png"),
  "-an",
  "-c:v",
  "libx264",
  "-pix_fmt",
  "yuv420p",
  "-crf",
  "24",
  "-movflags",
  "+faststart",
  join(PUBLIC, "og.mp4"),
]);
rmSync(dir, { recursive: true, force: true });
if (ff.exitCode !== 0) throw new Error(`ffmpeg failed: ${ff.stderr.toString()}`);
console.log(`wrote public/og.jpg and public/og.mp4 (${FRAMES} frames, loops seamlessly)`);
