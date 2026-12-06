// Every read the API makes. Each list is bounded, uses an index from migrations/0001_init.sql and
// selects only the columns its shape needs (optimizing-queries Q4, Q6, Q7).
import type {
  AdminMember,
  AdminPost,
  AdminPostCard,
  AdminProject,
  Confession,
  Submission,
  SubmissionStatus,
  DirectorMemberInput,
  DocNode,
  Member,
  Person,
  PersonCard,
  PersonKind,
  PersonSection,
  Photo,
  Post,
  PostCard,
  PostDraft,
  PostStatus,
  ProfileInput,
  Project,
  ProjectBadge,
  ProjectMedia,
  ProjectInput,
  Role,
  Viewer,
} from "../../src/lib/types";

const PERSON_CARD = "slug, name, kind, class_year, department, position, photo, cutout";
const POST_CARD = "slug, title, subtitle, author, summary, cover, published_at";
/** A post is live once published and its time has come; a future published_at is a scheduled post. */
const POST_LIVE = "published = 1 AND published_at <= ?";
/** Now as stored in published_at (ISO 8601, UTC); legacy dates ("2025-03-11") compare correctly against it. */
export const nowIso = () => new Date().toISOString();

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
    subtitle: String(r.subtitle ?? ""),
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

/** A member's projects as badges, in project order: one correlated subquery on the member_project primary key. */
const MEMBER_PROJECTS = `(SELECT json_group_array(json_object('slug', slug, 'title', title, 'href', href, 'badge', badge)) FROM (
  SELECT p.slug, p.title, p.href, p.badge FROM member_project mp JOIN project p ON p.id = mp.project_id WHERE mp.member_id = m.id ORDER BY p.sort
)) AS project_badges`;
const MEMBER_COLUMNS = `m.id, m.slug, m.name, m.active, m.grad_year, m.signal_class, m.penn_schools, m.interests, m.linkedin, m.website, m.instagram,
  m.github, m.position, m.photo, m.cutout, ${MEMBER_PROJECTS}`;

function badges(v: unknown): ProjectBadge[] {
  try {
    const a = JSON.parse(String(v ?? "[]")) as ProjectBadge[];
    return Array.isArray(a) ? a.map((b) => ({ slug: b.slug, title: b.title, href: b.href ?? "", badge: b.badge ?? null })) : [];
  } catch {
    return [];
  }
}

function toMember(r: Row): Member {
  return {
    slug: String(r.slug),
    name: String(r.name),
    active: Number(r.active) === 1,
    gradYear: r.grad_year == null ? null : Number(r.grad_year),
    signalClass: str(r.signal_class),
    pennSchools: strings(r.penn_schools),
    projects: badges(r.project_badges),
    interests: strings(r.interests),
    linkedin: str(r.linkedin),
    website: str(r.website),
    instagram: str(r.instagram),
    github: str(r.github),
    position: str(r.position),
    photo: str(r.photo),
    cutout: str(r.cutout),
  };
}

/** Every member (~190), current ones first, then by class and name: a full scan of a small table. */
export async function listMembers(db: D1Database): Promise<Member[]> {
  const { results } = await db
    .prepare(`SELECT ${MEMBER_COLUMNS} FROM member m ORDER BY m.active DESC, m.grad_year IS NULL, m.grad_year, m.name LIMIT 500`)
    .all<Row>();
  return results.map(toMember);
}

export async function listProjects(db: D1Database): Promise<Project[]> {
  const { results } = await db
    .prepare("SELECT slug, title, subtitle, description, href, cover, badge, period, media FROM project WHERE published = 1 ORDER BY sort LIMIT 100")
    .all<Row>();
  return results.map(toProject);
}

function toProject(r: Row): Project {
  return {
    slug: String(r.slug),
    title: String(r.title),
    subtitle: String(r.subtitle ?? ""),
    description: String(r.description ?? ""),
    href: String(r.href ?? ""),
    cover: str(r.cover),
    badge: str(r.badge),
    period: String(r.period ?? ""),
    media: projectMedia(r.media),
  };
}

const MEDIA_KINDS = new Set(["youtube", "video", "photo", "instagram"]);
/** The stored media list, keeping only well-formed entries (a bad row never breaks a page). */
function projectMedia(v: unknown): ProjectMedia[] {
  try {
    const a = JSON.parse(String(v ?? "[]")) as unknown;
    return Array.isArray(a) ? (a.filter((m) => m && typeof m === "object" && MEDIA_KINDS.has((m as { kind?: string }).kind ?? "")) as ProjectMedia[]) : [];
  } catch {
    return [];
  }
}

/** Seeded confessions, then approved submissions (ids offset so the two never collide as React keys). */
export async function listConfessions(db: D1Database): Promise<Confession[]> {
  const { results } = await db
    .prepare(
      `SELECT id, body FROM (
         SELECT id, body, 0 AS src FROM confession WHERE published = 1
         UNION ALL
         SELECT ${SUBMISSION_ID_OFFSET} + id, body, 1 FROM confession_submission WHERE status = 'approved'
       ) ORDER BY src, id LIMIT 800`,
    )
    .all<Row>();
  return results.map((r) => ({ id: Number(r.id), body: String(r.body) }));
}

// ---- Confession submissions (the moderation queue) ----

const SUBMISSION_ID_OFFSET = 1_000_000;

/** How many this sender has sent today, and how many are waiting overall. */
export async function submissionCounts(db: D1Database, clientHash: string): Promise<{ mine: number; pending: number }> {
  const r = await db
    .prepare(
      `SELECT (SELECT count(*) FROM confession_submission WHERE client_hash = ?1 AND created_at >= datetime('now', '-1 day')) AS mine,
              (SELECT count(*) FROM confession_submission WHERE status = 'pending') AS pending`,
    )
    .bind(clientHash)
    .first<Row>();
  return { mine: Number(r?.mine ?? 0), pending: Number(r?.pending ?? 0) };
}

/** Already on the wall or waiting (exact text, any case). */
export async function submissionExists(db: D1Database, body: string): Promise<boolean> {
  const r = await db
    .prepare(
      `SELECT 1 FROM confession_submission WHERE lower(body) = lower(?1) AND status != 'rejected'
       UNION ALL SELECT 1 FROM confession WHERE lower(body) = lower(?1) LIMIT 1`,
    )
    .bind(body)
    .first();
  return r !== null;
}

export async function addSubmission(db: D1Database, body: string, flags: string[], clientHash: string): Promise<void> {
  await db.batch([
    db.prepare("INSERT INTO confession_submission (body, flags, client_hash) VALUES (?, ?, ?)").bind(body, JSON.stringify(flags), clientHash),
    // Rate-limit hashes are only needed for a day: forget them after a week.
    db.prepare("UPDATE confession_submission SET client_hash = '' WHERE client_hash != '' AND created_at < datetime('now', '-7 days')"),
  ]);
}

export async function listSubmissions(db: D1Database, status: SubmissionStatus): Promise<Submission[]> {
  const { results } = await db
    .prepare(
      `SELECT s.id, s.body, s.status, s.flags, s.created_at, s.reviewed_at, m.name AS reviewer
       FROM confession_submission s LEFT JOIN users u ON u.id = s.reviewed_by LEFT JOIN member m ON m.id = u.member_id
       WHERE s.status = ?1
       ORDER BY CASE WHEN ?1 = 'pending' THEN s.created_at END ASC, s.reviewed_at DESC LIMIT 300`,
    )
    .bind(status)
    .all<Row>();
  return results.map((r) => ({
    id: Number(r.id),
    body: String(r.body),
    status: r.status as SubmissionStatus,
    flags: JSON.parse(String(r.flags ?? "[]")) as string[],
    createdAt: String(r.created_at),
    reviewedAt: r.reviewed_at ? String(r.reviewed_at) : null,
    reviewer: r.reviewer ? String(r.reviewer) : null,
  }));
}

export async function submissionStatusCounts(db: D1Database): Promise<Record<SubmissionStatus, number>> {
  // oxlint-disable-next-line app/no-unbounded-count -- director-only review page; an index-only scan of (status) on a small moderation table
  const { results } = await db.prepare("SELECT status, count(*) AS n FROM confession_submission GROUP BY status").all<Row>();
  const out: Record<SubmissionStatus, number> = { pending: 0, approved: 0, rejected: 0 };
  for (const r of results) out[r.status as SubmissionStatus] = Number(r.n);
  return out;
}

/** Approve, reject, or send back to the queue. False if there is no such submission. */
export async function reviewSubmission(db: D1Database, id: number, status: SubmissionStatus, userId: number): Promise<boolean> {
  const r = await db
    .prepare(
      `UPDATE confession_submission SET status = ?1,
         reviewed_by = CASE WHEN ?1 = 'pending' THEN NULL ELSE ?2 END,
         reviewed_at = CASE WHEN ?1 = 'pending' THEN NULL ELSE datetime('now') END
       WHERE id = ?3`,
    )
    .bind(status, userId, id)
    .run();
  return r.meta.changes > 0;
}

export async function listPosts(db: D1Database): Promise<PostCard[]> {
  const { results } = await db.prepare(`SELECT ${POST_CARD} FROM post WHERE ${POST_LIVE} ORDER BY published_at DESC LIMIT 200`).bind(nowIso()).all<Row>();
  return results.map(toPostCard);
}

const POST_AUTHORS = `(SELECT json_group_array(json_object('slug', slug, 'name', name)) FROM (
  SELECT m.slug, m.name FROM post_author pa JOIN member m ON m.id = pa.member_id WHERE pa.post_id = post.id ORDER BY pa.position
)) AS authors`;

function doc(v: unknown): DocNode | null {
  if (typeof v !== "string" || !v) return null;
  try {
    return JSON.parse(v) as DocNode;
  } catch {
    return null;
  }
}

export async function getPost(db: D1Database, slug: string): Promise<Post | null> {
  const r = await db
    .prepare(
      `SELECT ${POST_CARD}, body_md, body_doc, seo_title, seo_description, updated_at, ${POST_AUTHORS} FROM post WHERE slug = ? AND ${POST_LIVE} LIMIT 1`,
    )
    .bind(slug, nowIso())
    .first<Row>();
  return r ? toPost(r) : null;
}

function toPost(r: Row): Post {
  return {
    ...toPostCard(r),
    doc: doc(r.body_doc),
    bodyMd: String(r.body_md ?? ""),
    authors: JSON.parse(String(r.authors ?? "[]")) as Post["authors"],
    seoTitle: str(r.seo_title),
    seoDescription: str(r.seo_description),
    updatedAt: String(r.updated_at),
  };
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
export async function listSlugs(db: D1Database): Promise<{ people: string[]; posts: string[]; projects: string[] }> {
  const [people, posts, projects] = await db.batch<{ slug: string }>([
    db.prepare("SELECT slug FROM person WHERE published = 1 LIMIT 5000"),
    db.prepare(`SELECT slug FROM post WHERE ${POST_LIVE} LIMIT 5000`).bind(nowIso()),
    // Projects with a page here (/projects/<slug>).
    db.prepare("SELECT slug FROM project WHERE published = 1 AND href = '/projects/' || slug LIMIT 200"),
  ]);
  const slugs = (r: typeof people) => (r?.results ?? []).map((x) => x.slug);
  return { people: slugs(people), posts: slugs(posts), projects: slugs(projects) };
}

// ---------------------------------------------------------------------------------------------------------------
// /admin: logins, sessions and edits. Only worker/src/admin.ts calls these, behind a session check.
// Every lookup is by primary key or a unique index (users.penn_email, session.token_hash, member.slug, post.id).
// ---------------------------------------------------------------------------------------------------------------

export interface LoginRow {
  id: number;
  passwordHash: string;
  mustReset: boolean;
}

export async function findLogin(db: D1Database, email: string): Promise<LoginRow | null> {
  const r = await db.prepare("SELECT id, password_hash, must_reset FROM users WHERE penn_email = ? LIMIT 1").bind(email).first<Row>();
  return r ? { id: Number(r.id), passwordHash: String(r.password_hash), mustReset: Number(r.must_reset) === 1 } : null;
}

/** Failed logins for this email in the current window (the window restarts once it is older than windowStart). */
export async function loginFailures(db: D1Database, email: string, windowStart: string): Promise<number> {
  const r = await db.prepare("SELECT failures FROM login_attempt WHERE email = ? AND window_start > ? LIMIT 1").bind(email, windowStart).first<Row>();
  return r ? Number(r.failures) : 0;
}

export async function recordLoginFailure(db: D1Database, email: string, windowStart: string): Promise<void> {
  await db
    .prepare(
      `INSERT INTO login_attempt (email, failures, window_start) VALUES (?1, 1, ?2)
       ON CONFLICT (email) DO UPDATE SET
         failures = CASE WHEN window_start > ?3 THEN failures + 1 ELSE 1 END,
         window_start = CASE WHEN window_start > ?3 THEN window_start ELSE ?2 END`,
    )
    .bind(email, nowIso(), windowStart)
    .run();
}

export async function startSession(db: D1Database, userId: number, tokenHash: string, expiresAt: string, email: string): Promise<void> {
  await db.batch([
    db.prepare("INSERT INTO session (token_hash, user_id, expires_at) VALUES (?, ?, ?)").bind(tokenHash, userId, expiresAt),
    db.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").bind(userId),
    db.prepare("DELETE FROM login_attempt WHERE email = ?").bind(email),
    // Housekeeping on the user's own expired sessions (session_by_user index).
    db.prepare("DELETE FROM session WHERE user_id = ? AND expires_at < ?").bind(userId, nowIso()),
  ]);
}

export async function endSession(db: D1Database, tokenHash: string): Promise<void> {
  await db.prepare("DELETE FROM session WHERE token_hash = ?").bind(tokenHash).run();
}

/** The signed-in user for a session token hash, or null if it is unknown or expired. */
export async function viewerForSession(db: D1Database, tokenHash: string): Promise<(Viewer & { memberId: number }) | null> {
  const r = await db
    .prepare(
      `SELECT u.id AS user_id, u.member_id, u.role, u.must_reset, u.penn_email, u.personal_email, m.slug, m.name, m.photo
       FROM session s JOIN users u ON u.id = s.user_id JOIN member m ON m.id = u.member_id
       WHERE s.token_hash = ? AND s.expires_at > ? LIMIT 1`,
    )
    .bind(tokenHash, nowIso())
    .first<Row>();
  if (!r) return null;
  return {
    userId: Number(r.user_id),
    memberId: Number(r.member_id),
    memberSlug: String(r.slug),
    name: String(r.name),
    photo: str(r.photo),
    role: r.role as Role,
    mustReset: Number(r.must_reset) === 1,
    pennEmail: String(r.penn_email),
    personalEmail: str(r.personal_email),
  };
}

export async function passwordHashFor(db: D1Database, userId: number): Promise<string | null> {
  const r = await db.prepare("SELECT password_hash FROM users WHERE id = ? LIMIT 1").bind(userId).first<Row>();
  return r ? String(r.password_hash) : null;
}

/** New password (and, at first sign-in, the personal email); every other session of the user is signed out. */
export async function setPassword(db: D1Database, userId: number, hash: string, keepTokenHash: string, personalEmail?: string): Promise<void> {
  await db.batch([
    personalEmail === undefined
      ? db.prepare("UPDATE users SET password_hash = ?, must_reset = 0, updated_at = datetime('now') WHERE id = ?").bind(hash, userId)
      : db
          .prepare("UPDATE users SET password_hash = ?, must_reset = 0, personal_email = ?, updated_at = datetime('now') WHERE id = ?")
          .bind(hash, personalEmail, userId),
    db.prepare("DELETE FROM session WHERE user_id = ? AND token_hash != ?").bind(userId, keepTokenHash),
  ]);
}

/** A director sends someone back to the default password; their sessions end. */
export async function resetPassword(db: D1Database, memberSlug: string, hash: string): Promise<boolean> {
  const r = await db.prepare("SELECT u.id FROM users u JOIN member m ON m.id = u.member_id WHERE m.slug = ? LIMIT 1").bind(memberSlug).first<Row>();
  if (!r) return false;
  await db.batch([
    db.prepare("UPDATE users SET password_hash = ?, must_reset = 1, updated_at = datetime('now') WHERE id = ?").bind(hash, Number(r.id)),
    db.prepare("DELETE FROM session WHERE user_id = ?").bind(Number(r.id)),
  ]);
  return true;
}

const ADMIN_MEMBER = `${MEMBER_COLUMNS}, u.penn_email, u.personal_email, u.role, u.must_reset, u.last_login_at`;

function toAdminMember(r: Row): AdminMember & { id: number } {
  return {
    ...toMember(r),
    id: Number(r.id),
    pennEmail: str(r.penn_email),
    personalEmail: str(r.personal_email),
    role: (str(r.role) as Role | null) ?? null,
    claimed: r.must_reset != null && Number(r.must_reset) === 0,
  };
}

export async function getAdminMember(db: D1Database, slug: string): Promise<(AdminMember & { id: number }) | null> {
  const r = await db.prepare(`SELECT ${ADMIN_MEMBER} FROM member m LEFT JOIN users u ON u.member_id = m.id WHERE m.slug = ? LIMIT 1`).bind(slug).first<Row>();
  return r ? toAdminMember(r) : null;
}

/** Everyone, for directors (~190 rows). */
export async function listAdminMembers(db: D1Database): Promise<AdminMember[]> {
  const { results } = await db
    .prepare(`SELECT ${ADMIN_MEMBER} FROM member m LEFT JOIN users u ON u.member_id = m.id ORDER BY m.active DESC, m.name LIMIT 1000`)
    .all<Row>();
  return results.map((r) => {
    const { id: _id, ...m } = toAdminMember(r);
    return m;
  });
}

/** Replace a member's project tags with these slugs (unknown slugs are ignored). */
function setProjects(db: D1Database, memberId: number, projects: string[]): D1PreparedStatement[] {
  return [
    db.prepare("DELETE FROM member_project WHERE member_id = ?").bind(memberId),
    db
      .prepare("INSERT INTO member_project (member_id, project_id) SELECT ?, p.id FROM project p WHERE p.slug IN (SELECT value FROM json_each(?))")
      .bind(memberId, JSON.stringify(projects)),
  ];
}

const profileStatement = (db: D1Database, memberId: number, p: ProfileInput) =>
  db
    .prepare(
      `UPDATE member SET name = ?, grad_year = ?, penn_schools = ?, interests = ?, linkedin = ?, website = ?, instagram = ?, github = ?,
       updated_at = datetime('now') WHERE id = ?`,
    )
    .bind(p.name, p.gradYear, JSON.stringify(p.pennSchools), JSON.stringify(p.interests), p.linkedin, p.website, p.instagram, p.github, memberId);

export async function updateProfile(db: D1Database, memberId: number, p: ProfileInput): Promise<void> {
  await db.batch([
    profileStatement(db, memberId, p),
    ...setProjects(db, memberId, p.projects),
    db.prepare("UPDATE users SET personal_email = ?, updated_at = datetime('now') WHERE member_id = ?").bind(p.personalEmail, memberId),
  ]);
}

/** Director edit: the profile plus position, status, login email and role. A new Penn email creates the login. */
export async function updateMemberAsDirector(db: D1Database, memberId: number, p: DirectorMemberInput, newLoginHash: string | null): Promise<void> {
  const login: D1PreparedStatement[] = [];
  if (p.pennEmail) {
    login.push(
      db
        .prepare("UPDATE users SET penn_email = ?, personal_email = ?, role = ?, updated_at = datetime('now') WHERE member_id = ?")
        .bind(p.pennEmail, p.personalEmail, p.role, memberId),
    );
    if (newLoginHash)
      login.push(
        db
          .prepare("INSERT OR IGNORE INTO users (member_id, penn_email, personal_email, password_hash, role) VALUES (?, ?, ?, ?, ?)")
          .bind(memberId, p.pennEmail, p.personalEmail, newLoginHash, p.role),
      );
  }
  await db.batch([
    profileStatement(db, memberId, p),
    db.prepare("UPDATE member SET position = ?, active = ? WHERE id = ?").bind(p.position, p.active ? 1 : 0, memberId),
    ...setProjects(db, memberId, p.projects),
    ...login,
  ]);
}

export async function memberSlugTaken(db: D1Database, slug: string): Promise<boolean> {
  return (await db.prepare("SELECT 1 FROM member WHERE slug = ? LIMIT 1").bind(slug).first()) !== null;
}

export async function loginEmailOwner(db: D1Database, email: string): Promise<number | null> {
  const r = await db.prepare("SELECT member_id FROM users WHERE penn_email = ? LIMIT 1").bind(email).first<Row>();
  return r ? Number(r.member_id) : null;
}

/** A director adds someone: the member and, with a Penn email, their login on the default password. */
export async function createMember(db: D1Database, slug: string, p: DirectorMemberInput, loginHash: string | null): Promise<void> {
  const r = await db
    .prepare(
      `INSERT INTO member (slug, name, grad_year, penn_schools, interests, linkedin, website, instagram, github, position, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    )
    .bind(
      slug,
      p.name,
      p.gradYear,
      JSON.stringify(p.pennSchools),
      JSON.stringify(p.interests),
      p.linkedin,
      p.website,
      p.instagram,
      p.github,
      p.position,
      p.active ? 1 : 0,
    )
    .first<Row>();
  const id = Number(r?.id);
  await db.batch([
    ...setProjects(db, id, p.projects),
    ...(p.pennEmail && loginHash
      ? [
          db
            .prepare("INSERT INTO users (member_id, penn_email, personal_email, password_hash, role) VALUES (?, ?, ?, ?, ?)")
            .bind(id, p.pennEmail, p.personalEmail, loginHash, p.role),
        ]
      : []),
  ]);
}

/** A new photo replaces the old one; its background-removed cutout no longer matches, so it is cleared. */
export async function setMemberPhoto(db: D1Database, memberId: number, key: string): Promise<void> {
  await db.prepare("UPDATE member SET photo = ?, cutout = NULL, updated_at = datetime('now') WHERE id = ?").bind(key, memberId).run();
}

export async function listAdminProjects(db: D1Database): Promise<AdminProject[]> {
  const { results } = await db
    .prepare(
      `SELECT p.slug, p.title, p.subtitle, p.description, p.href, p.cover, p.badge, p.period, p.media, p.sort, p.published,
       (SELECT count(*) FROM member_project mp WHERE mp.project_id = p.id) AS members
       FROM project p ORDER BY p.published DESC, p.sort LIMIT 200`,
    )
    .all<Row>();
  return results.map((r) => ({ ...toProject(r), sort: Number(r.sort), published: Number(r.published) === 1, members: Number(r.members) }));
}

export async function upsertProject(db: D1Database, p: ProjectInput): Promise<void> {
  await db
    .prepare(
      `INSERT INTO project (slug, title, subtitle, description, href, cover, badge, period, sort, published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (slug) DO UPDATE SET title = excluded.title, subtitle = excluded.subtitle, description = excluded.description,
       href = excluded.href, cover = excluded.cover, badge = excluded.badge, period = excluded.period, sort = excluded.sort,
       published = excluded.published`,
    )
    .bind(p.slug, p.title, p.subtitle, p.description, p.href, p.cover, p.badge, p.period, p.sort, p.published ? 1 : 0)
    .run();
}

// ---- Posts ----

/** Who may edit: whoever started it, a byline, or someone named in the draft's bylines. Directors may edit all. */
const POST_MINE = `(post.created_by = ?1 OR EXISTS (SELECT 1 FROM post_author pa WHERE pa.post_id = post.id AND pa.member_id = ?2)
  OR EXISTS (SELECT 1 FROM json_each(post.draft, '$.authors') WHERE value = ?3))`;
const ADMIN_POST_CARD = `post.id, post.slug, post.title, post.author, post.published, post.published_at, post.updated_at, post.draft IS NOT NULL AS changed,
  json_extract(post.draft, '$.title') AS draft_title, ${POST_MINE} AS mine`;

function postStatus(r: Row, now: string): PostStatus {
  if (Number(r.published) !== 1) return "draft";
  return String(r.published_at) > now ? "scheduled" : "published";
}

function toAdminPostCard(r: Row, now: string): AdminPostCard {
  const status = postStatus(r, now);
  return {
    id: Number(r.id),
    title: str(r.draft_title) ?? String(r.title),
    slug: String(r.slug),
    status,
    changed: status !== "draft" && Number(r.changed) === 1,
    author: String(r.author),
    publishedAt: status === "draft" ? null : str(r.published_at),
    updatedAt: String(r.updated_at),
    mine: Number(r.mine) === 1,
  };
}

interface PostViewer {
  userId: number;
  memberId: number;
  memberSlug: string;
  director: boolean;
}

/** Posts the viewer can edit (directors: all), most recently edited first. */
export async function listAdminPosts(db: D1Database, v: PostViewer): Promise<AdminPostCard[]> {
  const now = nowIso();
  const { results } = await db
    .prepare(`SELECT ${ADMIN_POST_CARD} FROM post WHERE ?4 = 1 OR ${POST_MINE} ORDER BY post.updated_at DESC LIMIT 300`)
    .bind(v.userId, v.memberId, v.memberSlug, v.director ? 1 : 0)
    .all<Row>();
  return results.map((r) => toAdminPostCard(r, now));
}

/** The working copy of a post: its draft if it has unpublished edits, else the live version. */
export async function getAdminPost(db: D1Database, id: number, v: PostViewer): Promise<AdminPost | null> {
  const r = await db
    .prepare(
      `SELECT ${ADMIN_POST_CARD}, post.subtitle, post.summary, post.cover, post.body_doc, post.body_md, post.seo_title, post.seo_description, post.draft,
       (SELECT json_group_array(slug) FROM (SELECT m.slug FROM post_author pa JOIN member m ON m.id = pa.member_id WHERE pa.post_id = post.id ORDER BY pa.position)) AS author_slugs
       FROM post WHERE post.id = ?4 LIMIT 1`,
    )
    .bind(v.userId, v.memberId, v.memberSlug, id)
    .first<Row>();
  if (!r) return null;
  const card = toAdminPostCard(r, nowIso());
  if (!card.mine && !v.director) return null;
  const draft = doc(r.draft) as unknown as PostDraft | null;
  const live: PostDraft = {
    title: String(r.title),
    subtitle: String(r.subtitle ?? ""),
    slug: card.status === "draft" && String(r.slug).startsWith("draft-") ? "" : String(r.slug),
    summary: String(r.summary ?? ""),
    cover: str(r.cover),
    doc: doc(r.body_doc) ?? { type: "doc", content: [] },
    seoTitle: String(r.seo_title ?? ""),
    seoDescription: String(r.seo_description ?? ""),
    authors: JSON.parse(String(r.author_slugs ?? "[]")) as string[],
  };
  // An older Markdown post has no document yet: the editor converts legacyMd when it opens.
  return { ...card, draft: draft ?? live, legacyMd: draft || r.body_doc ? null : str(r.body_md) };
}

export async function createPost(db: D1Database, v: PostViewer, draft: PostDraft): Promise<number> {
  const placeholder = `draft-${crypto.randomUUID().slice(0, 8)}`;
  const r = await db
    .prepare(
      `INSERT INTO post (slug, title, author, body_md, published_at, published, draft, created_by, created_at)
       VALUES (?, ?, '', '', '', 0, ?, ?, datetime('now')) RETURNING id`,
    )
    .bind(placeholder, draft.title || "Untitled", JSON.stringify(draft), v.userId)
    .first<Row>();
  return Number(r?.id);
}

/** Autosave: only the draft column changes; the live post is untouched until it is published again. */
export async function saveDraft(db: D1Database, id: number, draft: PostDraft): Promise<string> {
  const r = await db
    .prepare("UPDATE post SET draft = ?, updated_at = datetime('now') WHERE id = ? RETURNING updated_at")
    .bind(JSON.stringify(draft), id)
    .first<Row>();
  return String(r?.updated_at ?? "");
}

export async function postSlugOwner(db: D1Database, slug: string): Promise<number | null> {
  const r = await db.prepare("SELECT id FROM post WHERE slug = ? LIMIT 1").bind(slug).first<Row>();
  return r ? Number(r.id) : null;
}

/** Bylines' display names, in order, for the post.author string. */
export async function memberNames(db: D1Database, slugs: string[]): Promise<{ slug: string; name: string; id: number }[]> {
  if (slugs.length === 0) return [];
  const { results } = await db
    .prepare("SELECT id, slug, name FROM member WHERE slug IN (SELECT value FROM json_each(?)) LIMIT 50")
    .bind(JSON.stringify(slugs))
    .all<Row>();
  const byslug = new Map(results.map((r) => [String(r.slug), { slug: String(r.slug), name: String(r.name), id: Number(r.id) }]));
  return slugs.map((s) => byslug.get(s)).filter((x) => x !== undefined);
}

/** Publish (now or at a future time) the draft: it becomes the live post, with its bylines. */
export async function publishPost(db: D1Database, id: number, draft: PostDraft, at: string, authors: { id: number }[], byline: string): Promise<void> {
  await db.batch([
    db
      .prepare(
        `UPDATE post SET slug = ?, title = ?, subtitle = ?, summary = ?, cover = ?, body_doc = ?, seo_title = ?, seo_description = ?, author = ?,
         published = 1, published_at = ?, draft = NULL, updated_at = datetime('now') WHERE id = ?`,
      )
      .bind(
        draft.slug,
        draft.title,
        draft.subtitle,
        draft.summary,
        draft.cover,
        JSON.stringify(draft.doc),
        draft.seoTitle || null,
        draft.seoDescription || null,
        byline,
        at,
        id,
      ),
    db.prepare("DELETE FROM post_author WHERE post_id = ?").bind(id),
    ...authors.map((a, i) => db.prepare("INSERT INTO post_author (post_id, member_id, position) VALUES (?, ?, ?)").bind(id, a.id, i)),
  ]);
}

/** Back to a draft: off the site, content kept (the live version becomes the working copy if there is no draft). */
export async function unpublishPost(db: D1Database, id: number): Promise<void> {
  await db.prepare("UPDATE post SET published = 0, updated_at = datetime('now') WHERE id = ?").bind(id).run();
}

/** Throw away unpublished edits on a live post. */
export async function discardDraft(db: D1Database, id: number): Promise<void> {
  await db.prepare("UPDATE post SET draft = NULL, updated_at = datetime('now') WHERE id = ?").bind(id).run();
}

export async function deletePost(db: D1Database, id: number): Promise<void> {
  await db.prepare("DELETE FROM post WHERE id = ?").bind(id).run();
}
