// Every read the API makes. Each list is bounded, uses an index from migrations/0001_init.sql and
// selects only the columns its shape needs (optimizing-queries Q4, Q6, Q7).
import type { Confession, Member, Person, PersonCard, PersonKind, PersonSection, Photo, Post, PostCard, Project } from "../../src/lib/types";

const PERSON_CARD = "slug, name, kind, class_year, department, position, photo, cutout";
const POST_CARD = "slug, title, author, summary, cover, published_at";

type Row = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);

function toPersonCard(r: Row): PersonCard {
  return {
    slug: String(r.slug),
    name: String(r.name),
    kind: r.kind as PersonKind,
    classYear: str(r.class_year),
    department: str(r.department),
    position: str(r.position),
    photo: str(r.photo),
    cutout: str(r.cutout),
  };
}

function toPostCard(r: Row): PostCard {
  return {
    slug: String(r.slug),
    title: String(r.title),
    author: String(r.author),
    summary: String(r.summary ?? ""),
    cover: str(r.cover),
    publishedAt: String(r.published_at),
  };
}

/** The whole published grid (~260 rows): small enough to send once and filter on the client (web-responsiveness R22). */
export async function listPeople(db: D1Database): Promise<PersonCard[]> {
  const { results } = await db
    .prepare(`SELECT ${PERSON_CARD} FROM person WHERE published = 1 ORDER BY kind = 'professor', class_year DESC, name LIMIT 1000`)
    .all<Row>();
  return results.map(toPersonCard);
}

export async function getPerson(db: D1Database, slug: string): Promise<Person | null> {
  const r = await db
    .prepare(`SELECT ${PERSON_CARD}, short_bio, linkedin, website, public_email, sections, updated_at FROM person WHERE slug = ? AND published = 1 LIMIT 1`)
    .bind(slug)
    .first<Row>();
  if (!r) return null;
  return {
    ...toPersonCard(r),
    shortBio: String(r.short_bio ?? ""),
    linkedin: str(r.linkedin),
    website: str(r.website),
    publicEmail: str(r.public_email),
    sections: JSON.parse(String(r.sections ?? "[]")) as PersonSection[],
    updatedAt: String(r.updated_at),
  };
}

const strings = (v: unknown): string[] => {
  try {
    const a = JSON.parse(String(v ?? "[]")) as unknown;
    return Array.isArray(a) ? a.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
};

/** Every member, current ones first, then by class and name. ~80 rows, so a full scan is cheap. */
export async function listMembers(db: D1Database): Promise<Member[]> {
  const { results } = await db
    .prepare(
      "SELECT slug, name, active, grad_year, signal_class, penn_schools, projects, interests, linkedin, website, instagram, github, position, photo, cutout FROM member ORDER BY active DESC, grad_year IS NULL, grad_year, name LIMIT 300",
    )
    .all<Row>();
  return results.map((r) => ({
    slug: String(r.slug),
    name: String(r.name),
    active: Number(r.active) === 1,
    gradYear: r.grad_year == null ? null : Number(r.grad_year),
    signalClass: str(r.signal_class),
    pennSchools: strings(r.penn_schools),
    projects: strings(r.projects),
    interests: strings(r.interests),
    linkedin: str(r.linkedin),
    website: str(r.website),
    instagram: str(r.instagram),
    github: str(r.github),
    position: str(r.position),
    photo: str(r.photo),
    cutout: str(r.cutout),
  }));
}

export async function listProjects(db: D1Database): Promise<Project[]> {
  const { results } = await db
    .prepare("SELECT slug, title, subtitle, description, href, cover FROM project WHERE published = 1 ORDER BY sort LIMIT 100")
    .all<Row>();
  return results.map((r) => ({
    slug: String(r.slug),
    title: String(r.title),
    subtitle: String(r.subtitle ?? ""),
    description: String(r.description ?? ""),
    href: String(r.href),
    cover: str(r.cover),
  }));
}

export async function listConfessions(db: D1Database): Promise<Confession[]> {
  const { results } = await db.prepare("SELECT id, body FROM confession WHERE published = 1 ORDER BY id LIMIT 500").all<Row>();
  return results.map((r) => ({ id: Number(r.id), body: String(r.body) }));
}

export async function listPosts(db: D1Database): Promise<PostCard[]> {
  const { results } = await db.prepare(`SELECT ${POST_CARD} FROM post WHERE published = 1 ORDER BY published_at DESC LIMIT 200`).all<Row>();
  return results.map(toPostCard);
}

export async function getPost(db: D1Database, slug: string): Promise<Post | null> {
  const r = await db.prepare(`SELECT ${POST_CARD}, body_md, updated_at FROM post WHERE slug = ? AND published = 1 LIMIT 1`).bind(slug).first<Row>();
  if (!r) return null;
  return { ...toPostCard(r), bodyMd: String(r.body_md), updatedAt: String(r.updated_at) };
}

export async function listPhotos(db: D1Database): Promise<Photo[]> {
  const { results } = await db.prepare("SELECT roll, frame, image, original, width, height FROM photo ORDER BY roll, frame LIMIT 500").all<Row>();
  return results.map((r) => ({
    roll: Number(r.roll),
    frame: Number(r.frame),
    image: String(r.image),
    original: str(r.original),
    width: Number(r.width),
    height: Number(r.height),
  }));
}

/** Every published slug, for the Next proxy's 404 check (seo S8). ~250 short strings. */
export async function listSlugs(db: D1Database): Promise<{ people: string[]; posts: string[] }> {
  const [people, posts] = await db.batch<{ slug: string }>([
    db.prepare("SELECT slug FROM person WHERE published = 1 LIMIT 5000"),
    db.prepare("SELECT slug FROM post WHERE published = 1 LIMIT 5000"),
  ]);
  return { people: (people?.results ?? []).map((r) => r.slug), posts: (posts?.results ?? []).map((r) => r.slug) };
}
