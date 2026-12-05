#!/usr/bin/env bun
/** The filler portrait for members without a photo: the Signal mark on brand navy. -> .wrangler/tmp/member-default.jpg (upload as members/default.jpg) */
import { join } from "node:path";

import sharp from "sharp";

import { BRAND_NAVY } from "../src/lib/brand";

const ROOT = join(import.meta.dir, "..");
const SIZE = 800;
const mark = await sharp(join(ROOT, "brand", "logo-source.png"))
  .resize(Math.round(SIZE * 0.42))
  .toBuffer();
const out = join(ROOT, ".wrangler", "tmp", "member-default.jpg");
await sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: BRAND_NAVY } })
  .composite([{ input: mark, gravity: "center" }])
  .jpeg({ quality: 85, mozjpeg: true })
  .toFile(out);
console.log(out);
