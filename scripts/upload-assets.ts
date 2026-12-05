#!/usr/bin/env bun
/**
 * Upload image assets to R2 (bucket signal-assets) and record photo dimensions for D1.
 *
 *   bun scripts/upload-assets.ts --from <dir> [--remote] [--only photos|site]
 *
 * <dir> layout (the legacy CRA tree): images/camera_{1,2,3}/*.JPG  and  site/* (logos, illustrations).
 * Photos: a web JPEG (2000px long edge, q82) at photos/roll-N/NN.jpg plus the scan at photos/roll-N/original/NN.jpg.
 * Site images go to site/<name> as-is. Writes content/photos.json (roll, frame, keys, width, height).
 * Default target is the local R2 used by `bun run dev:api`; pass --remote for production.
 */
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { basename, extname, join } from "node:path";

import sharp from "sharp";

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => {
  const i = args.indexOf(`--${n}`);
  return i === -1 ? undefined : args[i + 1];
};
const from = opt("from");
if (!from) throw new Error("--from <dir> is required");
const remote = flag("remote");
const only = opt("only");
const BUCKET = "signal-assets";
const TMP = join(import.meta.dir, "..", ".wrangler", "upload-tmp");
mkdirSync(TMP, { recursive: true });

const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp" };

async function put(key: string, file: string) {
  const type = TYPES[extname(file).toLowerCase()] ?? "application/octet-stream";
  const proc = Bun.spawn(
    ["bunx", "wrangler", "r2", "object", "put", `${BUCKET}/${key}`, "--file", file, "--content-type", type, remote ? "--remote" : "--local"],
    { cwd: join(import.meta.dir, "..", "worker"), stdout: "pipe", stderr: "pipe" },
  );
  if ((await proc.exited) !== 0) throw new Error(`upload failed for ${key}: ${await new Response(proc.stderr).text()}`);
}

/** Run uploads with bounded concurrency (wrangler is a process per object). */
async function pool<T>(items: T[], n: number, fn: (t: T) => Promise<void>) {
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) await fn(items[i++]!);
    }),
  );
}

if (!only || only === "photos") {
  const photos: { roll: number; frame: number; image: string; original: string; width: number; height: number }[] = [];
  const jobs: { key: string; file: string }[] = [];
  for (const roll of [1, 2, 3]) {
    const dir = join(from, "images", `camera_${roll}`);
    const files = readdirSync(dir)
      .filter((f) => /\.jpe?g$/i.test(f))
      .sort();
    for (const [i, f] of files.entries()) {
      const frame = i + 1;
      const nn = String(frame).padStart(2, "0");
      const src = join(dir, f);
      const web = join(TMP, `roll-${roll}-${nn}.jpg`);
      const info = await sharp(src)
        .rotate()
        .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 82, mozjpeg: true })
        .toFile(web);
      const image = `photos/roll-${roll}/${nn}.jpg`;
      const original = `photos/roll-${roll}/original/${nn}.jpg`;
      photos.push({ roll, frame, image, original, width: info.width, height: info.height });
      jobs.push({ key: image, file: web }, { key: original, file: src });
    }
  }
  writeFileSync(join(import.meta.dir, "..", "content", "photos.json"), JSON.stringify(photos, null, 1) + "\n");
  console.log(`photos: ${photos.length} frames, uploading ${jobs.length} objects to ${remote ? "remote" : "local"} R2...`);
  let done = 0;
  await pool(jobs, 6, async (j) => {
    await put(j.key, j.file);
    if (++done % 20 === 0) console.log(`  ${done}/${jobs.length}`);
  });
}

if (!only || only === "site") {
  const dir = join(from, "site");
  const files = readdirSync(dir);
  await pool(files, 6, (f) => put(`site/${basename(f)}`, join(dir, f)));
  console.log(`site: ${files.length} files -> site/*`);
}
console.log("done");
