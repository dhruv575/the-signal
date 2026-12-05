#!/usr/bin/env bun
/**
 * Copy every externally hosted image referenced in content/*.json into R2 and point the content at the R2 key.
 *
 *   bun scripts/mirror-images.ts [--remote]        then: bun run content:sql && wrangler d1 execute ... (see README)
 *
 * Images are re-encoded (long edge <= 1600px, JPEG q82; SVG kept as-is) to people/<slug>.jpg, team/<n>.jpg,
 * projects/<slug>.jpg, posts/<slug>.jpg. A URL that no longer loads is set to null (the site shows a generated
 * placeholder) and listed in content/missing-images.json so the originals can be found and re-uploaded.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";

const ROOT = join(import.meta.dir, "..");
const remote = process.argv.includes("--remote");
const TMP = join(ROOT, ".wrangler", "mirror-tmp");
mkdirSync(TMP, { recursive: true });

type Ref = { file: string; list: Record<string, unknown>[]; field: string; key: (row: Record<string, unknown>, i: number) => string };
const load = (f: string) => JSON.parse(readFileSync(join(ROOT, "content", f), "utf8")) as Record<string, unknown>[];
const files: Record<string, Record<string, unknown>[]> = {
  "people.json": load("people.json"),
  "team.json": load("team.json"),
  "projects.json": load("projects.json"),
  "posts.json": load("posts.json"),
};
const refs: Ref[] = [
  { file: "people.json", list: files["people.json"]!, field: "photo", key: (r) => `people/${r.slug}` },
  {
    file: "team.json",
    list: files["team.json"]!,
    field: "photo",
    key: (r) =>
      `team/${String(r.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}`,
  },
  { file: "projects.json", list: files["projects.json"]!, field: "cover", key: (r) => `projects/${r.slug}` },
  { file: "posts.json", list: files["posts.json"]!, field: "cover", key: (r) => `posts/${r.slug}` },
];

async function put(key: string, file: string, type: string) {
  const p = Bun.spawn(
    ["bunx", "wrangler", "r2", "object", "put", `signal-assets/${key}`, "--file", file, "--content-type", type, remote ? "--remote" : "--local"],
    {
      cwd: join(ROOT, "worker"),
      stdout: "pipe",
      stderr: "pipe",
    },
  );
  if ((await p.exited) !== 0) throw new Error(`upload ${key}: ${await new Response(p.stderr).text()}`);
}

const missing: { file: string; id: string; url: string; status: string }[] = [];
const jobs: (() => Promise<void>)[] = [];
for (const ref of refs) {
  ref.list.forEach((row, i) => {
    const url = row[ref.field];
    if (typeof url !== "string" || !/^https?:\/\//.test(url)) return;
    jobs.push(async () => {
      const base = ref.key(row, i);
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
        const type = res.headers.get("content-type") ?? "";
        if (!res.ok || !type.startsWith("image/")) throw new Error(`HTTP ${res.status} ${type}`);
        const buf = Buffer.from(await res.arrayBuffer());
        let key: string;
        let tmp: string;
        if (type.includes("svg")) {
          key = `${base}.svg`;
          tmp = join(TMP, key.replaceAll("/", "_"));
          writeFileSync(tmp, buf);
          await put(key, tmp, "image/svg+xml");
        } else {
          key = `${base}.jpg`;
          tmp = join(TMP, key.replaceAll("/", "_"));
          await sharp(buf)
            .rotate()
            .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
            .flatten({ background: "#ffffff" })
            .jpeg({ quality: 82, mozjpeg: true })
            .toFile(tmp);
          await put(key, tmp, "image/jpeg");
        }
        row[ref.field] = key;
      } catch (e) {
        missing.push({ file: ref.file, id: String(row.slug ?? row.name), url, status: (e as Error).message });
        row[ref.field] = null;
      }
    });
  });
}

let next = 0;
let done = 0;
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (next < jobs.length) {
      await jobs[next++]!();
      if (++done % 25 === 0) console.log(`  ${done}/${jobs.length}`);
    }
  }),
);
for (const [f, list] of Object.entries(files)) writeFileSync(join(ROOT, "content", f), JSON.stringify(list, null, 1) + "\n");
writeFileSync(join(ROOT, "content", "missing-images.json"), JSON.stringify(missing, null, 1) + "\n");
console.log(`mirrored ${jobs.length - missing.length}/${jobs.length}; ${missing.length} unreachable -> content/missing-images.json`);
