#!/usr/bin/env bun
/**
 * One-time import of the members directory sheet (every tab, Fall 2019 to Fall 2026) into content/.
 *
 *   bun scripts/import-directory.ts            reads content/private/sheet-extract.json
 *
 * - Adds everyone not yet in content/members.json: graduating 2026 or earlier -> Alumni, 2027 or later -> Member.
 * - Turns every member's free-text projects into project slugs, adding the missing projects (unlisted) to
 *   content/projects.json with a sticker badge (src/components/Stickers.tsx).
 * - Writes logins to content/private/users.json (gitignored: Penn emails never go in the public repo).
 * Phone numbers and Venmo handles were never extracted. Safe to re-run: existing entries are kept as they are.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..", "content");
const read = <T>(f: string): T => JSON.parse(readFileSync(join(ROOT, f), "utf8")) as T;
const write = (f: string, v: unknown) => writeFileSync(join(ROOT, f), JSON.stringify(v, null, 2) + "\n");

type SheetRow = [name: string, email: string, gradYear: string, schools: string, status: string, projects: string, interests: string, newestTab: string];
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
interface ProjectIn {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  href: string;
  cover: string | null;
  sort: number;
  published: boolean;
  badge?: string | null;
}
export interface UserIn {
  member: string;
  pennEmail: string;
  role: "member" | "director";
}

/** Project names as people wrote them -> project slug. Roles (Treasurer, External...) are not projects. */
const PROJECT_ALIASES: Record<string, string> = {
  "art fair": "art-fair",
  "art-fair": "art-fair",
  "vanity fair": "vanity-fair",
  "f@p": "f-at-p",
  "confessions on locust": "confessions-on-locust",
  timeline: "timeline",
  "signals of gratitude": "signals-of-gratitude",
  "penn picnic": "penn-picnic",
  picnic: "penn-picnic",
  "circle collective": "circle-collective",
  "circle collectivee": "circle-collective",
  "where we stand": "where-we-stand",
  "existential bread": "existential-bread",
  "hot ones": "hot-ones",
  "hot ones (lead)": "hot-ones",
  "humans of penn": "humans-of-penn",
  "penn through my eyes": "penn-through-my-eyes",
  "dear penn freshmen": "dear-penn-freshmen",
  "anti-resume project": "anti-resume",
  "anti resume": "anti-resume",
  squirrels: "squirrels-without-morality",
  "squirrels (lead)": "squirrels-without-morality",
  hometowns: "hometowns",
  "penn paths(?)": "deconstructing-penn-pathways",
};
const NOT_PROJECTS = new Set(["treasurer", "co-director", "external", "internal"]);

/** Projects that exist only as names so far: unlisted until a director gives them a page or link. */
const NEW_PROJECTS: Pick<ProjectIn, "slug" | "title" | "subtitle">[] = [
  { slug: "art-fair", title: "Art Fair", subtitle: "Student art, on the walk" },
  { slug: "vanity-fair", title: "Vanity Fair", subtitle: "" },
  { slug: "f-at-p", title: "F@P", subtitle: "" },
  { slug: "timeline", title: "Timeline", subtitle: "" },
  { slug: "signals-of-gratitude", title: "Signals of Gratitude", subtitle: "" },
  { slug: "penn-picnic", title: "Penn Picnic", subtitle: "" },
  { slug: "circle-collective", title: "Circle Collective", subtitle: "" },
  { slug: "existential-bread", title: "Existential Bread", subtitle: "" },
  { slug: "hometowns", title: "Hometowns", subtitle: "" },
];

/** Sticker for each project (keys of BADGES in src/components/Stickers.tsx). */
const BADGES: Record<string, string> = {
  "anti-resume": "resume",
  "confessions-on-locust": "love",
  "dear-penn-freshmen": "letter",
  "penn-through-my-eyes": "camera",
  "squirrels-without-morality": "acorn",
  pennbti: "bti",
  "humans-of-penn": "hello",
  "hot-ones": "pepper",
  "where-we-stand": "pin",
  "deconstructing-penn-pathways": "signpost",
  "art-fair": "palette",
  "vanity-fair": "mirror",
  "f-at-p": "fap",
  timeline: "timeline",
  "signals-of-gratitude": "thanks",
  "penn-picnic": "picnic",
  "circle-collective": "circles",
  "existential-bread": "bread",
  hometowns: "house",
};

const SCHOOLS: Record<string, string[]> = {
  cas: ["College"],
  sas: ["College"],
  college: ["College"],
  seas: ["Engineering"],
  eng: ["Engineering"],
  engineering: ["Engineering"],
  wh: ["Wharton"],
  wharton: ["Wharton"],
  nurs: ["Nursing"],
  nursing: ["Nursing"],
  lsm: ["College", "Wharton"],
  "m&t": ["Engineering", "Wharton"],
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z]/g, "");
const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function projectSlugs(text: string, unknown: Set<string>): string[] {
  const out = new Set<string>();
  for (const raw of text.split(",")) {
    const k = raw.trim().toLowerCase();
    if (!k || NOT_PROJECTS.has(k)) continue;
    const slug = PROJECT_ALIASES[k];
    if (slug) out.add(slug);
    else unknown.add(raw.trim());
  }
  return [...out];
}
function schools(text: string): string[] {
  const out = new Set<string>();
  for (const part of text.split(/[,+/&]/)) for (const s of SCHOOLS[part.trim().toLowerCase()] ?? []) out.add(s);
  return ["College", "Wharton", "Engineering", "Nursing"].filter((s) => out.has(s));
}
function interests(text: string): string[] {
  return text
    .split(/[,;]/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length > 1 && s.length < 80);
}

const sheet = read<{ people: SheetRow[] }>("private/sheet-extract.json").people;
const members = read<MemberIn[]>("members.json");
const projects = read<ProjectIn[]>("projects.json");
const unknownProjects = new Set<string>();

// Projects: badges on every project, the missing ones added unlisted after the existing ones.
let sort = Math.max(...projects.map((p) => p.sort)) + 1;
for (const np of NEW_PROJECTS) {
  if (projects.some((p) => p.slug === np.slug)) continue;
  projects.push({ ...np, description: "", href: "", cover: null, sort: sort++, published: false });
}
for (const p of projects) p.badge = BADGES[p.slug] ?? p.badge ?? null;

// Existing members: free-text projects -> slugs.
const bySlug = new Set(projects.map((p) => p.slug));
for (const m of members) m.projects = [...new Set(m.projects.flatMap((p) => (bySlug.has(p) ? [p] : projectSlugs(p, unknownProjects))))];

const byName = new Map(members.map((m) => [norm(m.name), m]));
const users: UserIn[] = [];
const noLogin: string[] = [];
const added: Record<string, string[]> = { Alumni: [], Member: [] };

for (const [name, email, year, schoolText, , projectText, interestText, tab] of sheet) {
  let m = byName.get(norm(name));
  const gradYear = Number(year) || null;
  if (!m) {
    // No grad year in the sheet: anyone only in the 2025-26 directories is still a member, older tabs are alumni.
    const alum = gradYear ? gradYear <= 2026 : !/2026|2025/.test(tab);
    let slug = slugify(name);
    for (let i = 2; members.some((x) => x.slug === slug); i++) slug = `${slugify(name)}-${i}`;
    m = {
      slug,
      name,
      gradYear,
      signalClass: null,
      pennSchools: schools(schoolText),
      projects: projectSlugs(projectText, unknownProjects),
      interests: interests(interestText),
      linkedin: null,
      website: null,
      instagram: null,
      github: null,
      position: alum ? "Alumni" : "Member",
      photo: null,
      cutout: null,
      active: !alum,
    };
    members.push(m);
    byName.set(norm(name), m);
    added[m.position!]!.push(name);
  } else {
    m.projects = [...new Set([...m.projects, ...projectSlugs(projectText, unknownProjects)])];
  }
  const pennEmail = email.trim().toLowerCase();
  if (/@([a-z]+\.)?upenn\.edu$/.test(pennEmail)) {
    if (!users.some((u) => u.member === m.slug || u.pennEmail === pennEmail))
      users.push({ member: m.slug, pennEmail, role: m.position === "Co-director" ? "director" : "member" });
  } else noLogin.push(`${name} (${email ? "no Penn email" : "no email"})`);
}
// Current members with no position are members.
for (const m of members) if (!m.position) m.position = m.gradYear && m.gradYear <= 2026 ? "Alumni" : "Member";
const reported = new Set(noLogin.map((n) => n.split(" (")[0]));
for (const m of members) if (!users.some((u) => u.member === m.slug) && !reported.has(m.name)) noLogin.push(`${m.name} (not in the sheet)`);

write("members.json", members);
write("projects.json", projects);
write("private/users.json", users);
console.log(`members: ${members.length} (+${added.Alumni!.length} alumni, +${added.Member!.length} members: ${added.Member!.join(", ")})`);
console.log(`logins: ${users.length} (${users.filter((u) => u.role === "director").length} directors)`);
console.log(`no login: ${noLogin.join("; ")}`);
if (unknownProjects.size) console.log(`unmapped project names: ${[...unknownProjects].join(", ")}`);
