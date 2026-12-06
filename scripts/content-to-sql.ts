#!/usr/bin/env bun
/**
 * content/*.json -> two SQL files in worker/seed/ (gitignored):
 *
 *   content.sql    full reload of the read-only content: Anti-Resume people, confessions, photos.
 *   bootstrap.sql  insert-only seed of what /admin edits: members, projects, member projects, posts, logins.
 *                  INSERT OR IGNORE everywhere, so re-running never overwrites an edit made in /admin.
 *
 *   DEFAULT_PASSWORD=... bun scripts/content-to-sql.ts
 *   cd worker && wrangler d1 execute DB --local --file=seed/content.sql && wrangler d1 execute DB --local --file=seed/bootstrap.sql
 *
 * Logins come from content/private/users.json (gitignored), each with DEFAULT_PASSWORD hashed and must_reset = 1.
 * Without DEFAULT_PASSWORD no logins are written. Images are R2 keys; uploads happen in scripts/upload-assets.ts.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { hashPassword } from "../worker/src/auth";

const ROOT = join(import.meta.dir, "..");
const read = <T>(f: string): T => JSON.parse(readFileSync(join(ROOT, "content", f), "utf8")) as T;

/** SQL literal: strings quoted with '' escaping, null as NULL, booleans as 0/1. */
function lit(v: unknown): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "boolean") return v ? "1" : "0";
  if (typeof v === "number") return String(v);
  return `'${String(v).replaceAll("'", "''")}'`;
}
function insert(table: string, rows: object[], verb = "INSERT"): string[] {
  return rows.map(
    (r) =>
      `${verb} INTO ${table} (${Object.keys(r).join(", ")}) VALUES (${Object.values(r as Record<string, unknown>)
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
  badge: string | null;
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

const sql: string[] = ["DELETE FROM person;", "DELETE FROM confession;", "DELETE FROM photo;"];
const boot: string[] = [];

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
const projects = read<ProjectIn[]>("projects.json");
boot.push(
  ...insert(
    "project",
    projects.map((p) => ({
      slug: p.slug,
      title: p.title,
      subtitle: p.subtitle,
      description: p.description,
      href: p.href,
      cover: p.cover,
      sort: p.sort,
      published: p.published,
      badge: p.badge,
    })),
    "INSERT OR IGNORE",
  ),
  // Projects that existed before badges: give them one, without overriding a badge chosen in /admin.
  ...projects.filter((p) => p.badge).map((p) => `UPDATE project SET badge = ${lit(p.badge)} WHERE slug = ${lit(p.slug)} AND badge IS NULL;`),
);
sql.push(
  ...insert(
    "confession",
    read<string[]>("confessions.json").map((body) => ({ body })),
  ),
);
boot.push(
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
      created_at: p.publishedAt,
    })),
    "INSERT OR IGNORE",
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
const members = read<MemberIn[]>("members.json");
boot.push(
  ...insert(
    "member",
    members.map((m) => ({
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
    "INSERT OR IGNORE",
  ),
);

// Member projects, only into an empty table: once anyone has edited tags in /admin, the seed leaves them alone.
// (SQLite evaluates the NOT EXISTS before inserting, so the whole set goes in at once.)
const pairs = members.flatMap((m) => m.projects.map((p) => [m.slug, p]));
boot.push(
  `INSERT INTO member_project (member_id, project_id) SELECT m.id, p.id FROM json_each(${lit(JSON.stringify(pairs))}) j ` +
    "JOIN member m ON m.slug = j.value ->> 0 JOIN project p ON p.slug = j.value ->> 1 WHERE NOT EXISTS (SELECT 1 FROM member_project);",
);

// Logins (private file, never committed): the shared default password, to be replaced at first sign-in.
interface UserIn {
  member: string;
  pennEmail: string;
  role: "member" | "director";
}
/** DEFAULT_PASSWORD from the environment, else from worker/.dev.vars (gitignored; the local Worker reads it too). */
function readDefaultPassword(): string | undefined {
  if (process.env.DEFAULT_PASSWORD) return process.env.DEFAULT_PASSWORD;
  const vars = join(ROOT, "worker", ".dev.vars");
  if (!existsSync(vars)) return undefined;
  return /^DEFAULT_PASSWORD\s*=\s*"?([^"\r\n]*)"?/m.exec(readFileSync(vars, "utf8"))?.[1];
}
const usersFile = join(ROOT, "content", "private", "users.json");
const defaultPassword = readDefaultPassword();
let logins = 0;
if (!existsSync(usersFile)) console.warn("content/private/users.json missing: no logins written");
else if (!defaultPassword) console.warn("DEFAULT_PASSWORD not set: no logins written");
else {
  const users = JSON.parse(readFileSync(usersFile, "utf8")) as UserIn[];
  for (const u of users) {
    const hash = await hashPassword(defaultPassword);
    boot.push(
      `INSERT OR IGNORE INTO users (member_id, penn_email, password_hash, role) SELECT id, ${lit(u.pennEmail)}, ${lit(hash)}, ${lit(u.role)} FROM member WHERE slug = ${lit(u.member)};`,
    );
  }
  logins = users.length;
}

mkdirSync(join(ROOT, "worker", "seed"), { recursive: true });
writeFileSync(join(ROOT, "worker", "seed", "content.sql"), sql.join("\n") + "\n");
writeFileSync(join(ROOT, "worker", "seed", "bootstrap.sql"), boot.join("\n") + "\n");
console.log(`wrote worker/seed/content.sql (${sql.length} statements) and bootstrap.sql (${boot.length}, ${logins} logins)`);
