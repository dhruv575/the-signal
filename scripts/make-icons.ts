#!/usr/bin/env bun
/**
 * Derive the app icons and the default share card from the Signal logo (brand/logo-source.png, not served).
 *   bun scripts/make-icons.ts
 * Writes: src/app/icon.png (512), src/app/apple-icon.png (180, opaque), src/app/favicon.ico (32/48 PNG-in-ICO),
 *         public/brand/logo.png (256, header mark), public/og.jpg (1200x630, seo S16).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";

const ROOT = join(import.meta.dir, "..");
const SRC = join(ROOT, "brand", "logo-source.png");
const NAVY = { r: 10, g: 36, b: 99, alpha: 1 };

// The source is 1000x1033 with white margin under the disc: crop to the disc, then mask it round.
const disc = await sharp(SRC).extract({ left: 48, top: 18, width: 884, height: 884 }).png().toBuffer();
const mask = Buffer.from(`<svg width="884" height="884"><circle cx="442" cy="442" r="440" fill="#fff"/></svg>`);
const round = await sharp(disc)
  .composite([{ input: mask, blend: "dest-in" }])
  .png()
  .toBuffer();

mkdirSync(join(ROOT, "public", "brand"), { recursive: true });
await sharp(round)
  .resize(256, 256)
  .png()
  .toFile(join(ROOT, "public", "brand", "logo.png"));
await sharp(round)
  .resize(512, 512)
  .png()
  .toFile(join(ROOT, "src", "app", "icon.png"));
await sharp(round)
  .resize(180, 180)
  .flatten({ background: NAVY })
  .png()
  .toFile(join(ROOT, "src", "app", "apple-icon.png"));

// favicon.ico: an ICO container holding 32px and 48px PNGs.
const sizes = [32, 48];
const pngs = await Promise.all(sizes.map((s) => sharp(round).resize(s, s).png().toBuffer()));
const header = Buffer.alloc(6 + 16 * pngs.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(pngs.length, 4);
let offset = header.length;
pngs.forEach((png, i) => {
  const e = 6 + i * 16;
  header.writeUInt8(sizes[i]!, e);
  header.writeUInt8(sizes[i]!, e + 1);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(png.length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += png.length;
});
writeFileSync(join(ROOT, "src", "app", "favicon.ico"), Buffer.concat([header, ...pngs]));

// Default share card: navy field, the mark, the wordmark and the line.
const text = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <text x="420" y="300" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="92" font-weight="600" fill="#ffffff" letter-spacing="-2">The Signal</text>
  <text x="424" y="370" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="36" fill="#c9d4f2">in the noise at Penn</text>
</svg>`);
const mark = await sharp(round).resize(260, 260).png().toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 4, background: NAVY } })
  .composite([
    { input: mark, left: 110, top: 185 },
    { input: text, left: 0, top: 0 },
  ])
  .flatten({ background: NAVY })
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile(join(ROOT, "public", "og.jpg"));
console.log("icons + og.jpg written");
