#!/usr/bin/env bun
/**
 * content/*.json -> worker/seed/content.sql: a full, idempotent reload of every content table.
 *
 *   bun scripts/content-to-sql.ts
 *   cd worker && wrangler d1 execute DB --local --file=seed/content.sql      (or --remote)
 *
 * content/ is the source of truth until there is an editor; edit the JSON, regenerate, re-run.
 * Local site images (site/*) are referenced by R2 key; uploads happen in scripts/upload-assets.ts.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const read = <T>(f: string): T => JSON.parse(readFileSync(join(ROOT, "content", f), "utf8")) as T;

/** SQL literal: strings quoted with '' escaping, null as NULL, booleans as 0/1. */
function lit(v: unknown): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "boolean") return v ? "1" : "0";
  if (typeof v === "number") return String(v);
  return `'${String(v).replaceAll("'", "''")}'`;
}
function insert(table: string, rows: object[]): string[] {
  return rows.map(
    (r) =>
      `INSERT INTO ${table} (${Object.keys(r).join(", ")}) VALUES (${Object.values(r as Record<string, unknown>)
        .map(lit)
        .join(", ")});`,
  );
}

interface PersonIn {
  slug: string;
  name: string;
  kind: string;
  cohort: string;
  classYear: string | null;
  department: string | null;
  position: string | null;
  shortBio: string;
  photo: string | null;
  cutout: string | null;
  linkedin: string | null;
  website: string | null;
  publicEmail: string | null;
  sections: unknown[];
  published: boolean;
}
interface ProjectIn {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  href: string;
  cover: string | null;
  sort: number;
  published: boolean;
}
interface PostIn {
  slug: string;
  title: string;
  author: string;
  summary: string;
  cover: string | null;
  publishedAt: string;
  published: boolean;
  bodyFile: string;
}
interface PhotoIn {
  roll: number;
  frame: number;
  image: string;
  original: string;
  width: number;
  height: number;
}

const sql: string[] = [
  "DELETE FROM person;",
  "DELETE FROM project;",
  "DELETE FROM confession;",
  "DELETE FROM post;",
  "DELETE FROM photo;",
  "DELETE FROM member;",
];

sql.push(
  ...insert(
    "person",
    read<PersonIn[]>("people.json").map((p) => ({
      slug: p.slug,
      name: p.name,
      kind: p.kind,
      cohort: p.cohort,
      class_year: p.classYear,
      department: p.department,
      position: p.position,
      short_bio: p.shortBio,
      photo: p.photo,
      cutout: p.cutout,
      linkedin: p.linkedin,
      website: p.website,
      public_email: p.publicEmail,
      sections: JSON.stringify(p.sections),
      published: p.published,
    })),
  ),
);
sql.push(
  ...insert(
    "project",
    read<ProjectIn[]>("projects.json").map((p) => ({
      slug: p.slug,
      title: p.title,
      subtitle: p.subtitle,
      description: p.description,
      href: p.href,
      cover: p.cover,
      sort: p.sort,
      published: p.published,
    })),
  ),
);
sql.push(
  ...insert(
    "confession",
    read<string[]>("confessions.json").map((body) => ({ body })),
  ),
);
sql.push(
  ...insert(
    "post",
    read<PostIn[]>("posts.json").map((p) => ({
      slug: p.slug,
      title: p.title,
      author: p.author,
      summary: p.summary,
      cover: p.cover,
      published_at: p.publishedAt,
      published: p.published,
      body_md: readFileSync(join(ROOT, "content", p.bodyFile), "utf8"),
    })),
  ),
);
let photos: PhotoIn[] = [];
try {
  photos = read<PhotoIn[]>("photos.json");
} catch {
  console.warn("content/photos.json missing: run scripts/upload-assets.ts first; photo table left empty");
}
sql.push(...insert("photo", photos));

interface MemberIn {
  slug: string;
  name: string;
  gradYear: number | null;
  signalClass: string | null;
  pennSchools: string[];
  projects: string[];
  interests: string[];
  linkedin: string | null;
  website: string | null;
  instagram: string | null;
  github: string | null;
  position: string | null;
  photo: string | null;
  cutout: string | null;
  active: boolean;
}
sql.push(
  ...insert(
    "member",
    read<MemberIn[]>("members.json").map((m) => ({
      slug: m.slug,
      name: m.name,
      grad_year: m.gradYear,
      signal_class: m.signalClass,
      penn_schools: JSON.stringify(m.pennSchools),
      projects: JSON.stringify(m.projects),
      interests: JSON.stringify(m.interests),
      linkedin: m.linkedin,
      website: m.website,
      instagram: m.instagram,
      github: m.github,
      position: m.position,
      photo: m.photo,
      cutout: m.cutout,
      active: m.active,
    })),
  ),
);

mkdirSync(join(ROOT, "worker", "seed"), { recursive: true });
writeFileSync(join(ROOT, "worker", "seed", "content.sql"), sql.join("\n") + "\n");
console.log(`wrote worker/seed/content.sql (${sql.length} statements)`);
