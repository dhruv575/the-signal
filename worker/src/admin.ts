// /admin/*: the signed-in API behind thesign.al/admin. The Next server calls it with the session token from its
// httpOnly cookie (Authorization: Bearer <token>); browsers never call it directly. Responses are never cached.
//
// Roles: every member edits their own profile and their own posts' drafts. Directors (the co-directors) edit
// anyone, add people, manage projects and publish. A member on the shared default password can only finish setup.
import { Hono, type Context } from "hono";

import {
  SCHOOLS,
  POST_LIMITS,
  type DirectorMemberInput,
  type DocNode,
  type PostDraft,
  type ProfileInput,
  type ProjectInput,
  type Role,
} from "../../src/lib/types";
import { hashPassword, newToken, passwordProblem, tokenHash, verifyPassword } from "./auth";
import * as db from "./db";

export type AdminEnv = { Bindings: { DB: D1Database; BUCKET: R2Bucket; DEFAULT_PASSWORD?: string } };
type Viewer = NonNullable<Awaited<ReturnType<typeof db.viewerForSession>>>;
type Ctx = Context<AdminEnv & { Variables: { viewer: Viewer; tokenHash: string } }>;

const SESSION_DAYS = 30;
const MAX_FAILURES = 8;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_IMAGE = 8 * 1024 * 1024;
const MAX_DOC = 1024 * 1024;

const admin = new Hono<AdminEnv & { Variables: { viewer: Viewer; tokenHash: string } }>();

const send = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
/** A refusal the editor can show as is. */
const fail = (status: number, error: string, message: string, field?: string) => send({ error, message, ...(field ? { field } : {}) }, status);

class Invalid extends Error {
  constructor(
    message: string,
    readonly field?: string,
  ) {
    super(message);
  }
}

// ---- Input checks (hand-written: the shapes are small and each message is written for the person editing) ----

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
function text(v: unknown, field: string, max: number, required = false): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (required && !s) throw new Invalid("This can't be empty.", field);
  if (s.length > max) throw new Invalid(`Keep this under ${max} characters.`, field);
  return s;
}
const optional = (v: unknown, field: string, max: number) => text(v, field, max) || null;
function email(v: unknown, field: string, required = false): string | null {
  const s = text(v, field, 254, required).toLowerCase();
  if (!s) return null;
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(s)) throw new Invalid("That doesn't look like an email address.", field);
  return s;
}
function pennEmail(v: unknown, field: string): string | null {
  const s = email(v, field);
  if (s && !/@([a-z]+\.)?upenn\.edu$/.test(s)) throw new Invalid("Use a Penn email (ending in upenn.edu).", field);
  return s;
}
function url(v: unknown, field: string): string | null {
  const s = text(v, field, 300);
  if (!s) return null;
  const withScheme = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withScheme);
    if (!u.hostname.includes(".")) throw new Error();
    return u.toString();
  } catch {
    throw new Invalid("That doesn't look like a link.", field);
  }
}
function instagram(v: unknown): string | null {
  const s = text(v, "instagram", 120)
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/\/.*$/, "");
  if (!s) return null;
  if (!/^[A-Za-z0-9._]{1,30}$/.test(s)) throw new Invalid("Use your Instagram username.", "instagram");
  return s;
}
function gradYear(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1990 || n > 2040) throw new Invalid("Use a year like 2027.", "gradYear");
  return n;
}
function list(v: unknown, field: string, maxItems: number, maxLen: number): string[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) throw new Invalid("Expected a list.", field);
  const out = [...new Set(v.map((x) => text(x, field, maxLen)).filter(Boolean))];
  if (out.length > maxItems) throw new Invalid(`Keep it to ${maxItems} or fewer.`, field);
  return out;
}
function slug(v: unknown, field: string, max: number): string {
  const s = text(v, field, max).toLowerCase();
  if (s && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) throw new Invalid("Use lowercase letters, numbers and dashes.", field);
  return s;
}
const imageKey = (v: unknown, field: string) => {
  const s = optional(v, field, 300);
  if (s && !/^(uploads|posts|projects|members|team|site)\/[\w./-]+$/.test(s) && !s.startsWith("https://")) throw new Invalid("Unknown image.", field);
  return s;
};

function profileInput(b: Record<string, unknown>): ProfileInput {
  const schools = list(b.pennSchools, "pennSchools", 4, 20);
  if (schools.some((s) => !(SCHOOLS as readonly string[]).includes(s))) throw new Invalid("Pick from the four schools.", "pennSchools");
  return {
    name: text(b.name, "name", 80, true),
    gradYear: gradYear(b.gradYear),
    pennSchools: SCHOOLS.filter((s) => schools.includes(s)),
    interests: list(b.interests, "interests", 20, 60),
    projects: list(b.projects, "projects", 30, 80),
    linkedin: url(b.linkedin, "linkedin"),
    website: url(b.website, "website"),
    instagram: instagram(b.instagram),
    github: url(b.github, "github"),
    personalEmail: email(b.personalEmail, "personalEmail"),
  };
}
function directorInput(b: Record<string, unknown>): DirectorMemberInput {
  const role = b.role === "director" ? "director" : "member";
  return {
    ...profileInput(b),
    position: text(b.position, "position", 40) || "Member",
    active: b.active !== false,
    pennEmail: pennEmail(b.pennEmail, "pennEmail"),
    role: role as Role,
  };
}
function projectInput(slugParam: string, b: Record<string, unknown>): ProjectInput {
  const href = text(b.href, "href", 300);
  if (href && !href.startsWith("/") && !/^https?:\/\//.test(href)) throw new Invalid("Use a full link (https://…) or a path on this site (/…).", "href");
  return {
    slug: slug(slugParam, "slug", 60),
    title: text(b.title, "title", 80, true),
    subtitle: text(b.subtitle, "subtitle", 120),
    description: text(b.description, "description", 2000),
    href,
    cover: imageKey(b.cover, "cover"),
    badge: optional(b.badge, "badge", 40),
    period: text(b.period, "period", 40),
    sort: Number.isInteger(b.sort) ? Number(b.sort) : 100,
    published: b.published === true,
  };
}
function draftInput(b: Record<string, unknown>): PostDraft {
  const d = b.doc;
  if (!isObj(d) || d.type !== "doc") throw new Invalid("The article body is missing.", "doc");
  if (JSON.stringify(d).length > MAX_DOC) throw new Invalid("This article is too long to save. Split it into two.", "doc");
  return {
    title: text(b.title, "title", POST_LIMITS.title),
    subtitle: text(b.subtitle, "subtitle", POST_LIMITS.subtitle),
    slug: slug(b.slug, "slug", POST_LIMITS.slug),
    summary: text(b.summary, "summary", POST_LIMITS.summary),
    cover: imageKey(b.cover, "cover"),
    doc: d as unknown as DocNode,
    seoTitle: text(b.seoTitle, "seoTitle", POST_LIMITS.seoTitle),
    seoDescription: text(b.seoDescription, "seoDescription", POST_LIMITS.seoDescription),
    authors: list(b.authors, "authors", 8, 80),
  };
}

async function body(c: Ctx | Context<AdminEnv>): Promise<Record<string, unknown>> {
  const b = (await c.req.json().catch(() => null)) as unknown;
  if (!isObj(b)) throw new Invalid("Expected a JSON object.");
  return b;
}

/** Image bytes, checked by their magic numbers (not the claimed type). */
async function image(c: Ctx): Promise<{ bytes: ArrayBuffer; ext: string; type: string }> {
  const len = Number(c.req.header("content-length") ?? 0);
  if (len > MAX_IMAGE) throw new Invalid("Images can be up to 8 MB.");
  const bytes = await c.req.arrayBuffer();
  if (bytes.byteLength === 0) throw new Invalid("No image received.");
  if (bytes.byteLength > MAX_IMAGE) throw new Invalid("Images can be up to 8 MB.");
  const h = new Uint8Array(bytes.slice(0, 12));
  const ascii = (a: number, b: number) => String.fromCharCode(...h.slice(a, b));
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return { bytes, ext: "jpg", type: "image/jpeg" };
  if (h[0] === 0x89 && ascii(1, 4) === "PNG") return { bytes, ext: "png", type: "image/png" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { bytes, ext: "webp", type: "image/webp" };
  if (ascii(0, 3) === "GIF") return { bytes, ext: "gif", type: "image/gif" };
  if (ascii(4, 12) === "ftypavif") return { bytes, ext: "avif", type: "image/avif" };
  throw new Invalid("Use a JPEG, PNG, WebP, GIF or AVIF image.");
}
async function store(c: Ctx, prefix: string): Promise<string> {
  const img = await image(c);
  const key = `${prefix}-${crypto.randomUUID().slice(0, 8)}.${img.ext}`;
  await c.env.BUCKET.put(key, img.bytes, { httpMetadata: { contentType: img.type, cacheControl: "public, max-age=31536000, immutable" } });
  return key;
}

admin.onError((err) => {
  if (err instanceof Invalid) return fail(400, "invalid", err.message, err.field);
  console.error(err);
  return fail(500, "server_error", "Something went wrong on our side. Try again in a moment.");
});

// ---- Sessions ----

admin.post("/login", async (c) => {
  const b = await body(c);
  const addr = text(b.email, "email", 254).toLowerCase();
  const password = typeof b.password === "string" ? b.password : "";
  if (!addr || !password) return fail(400, "invalid", "Enter your Penn email and password.");
  const windowStart = new Date(Date.now() - WINDOW_MS).toISOString();
  if ((await db.loginFailures(c.env.DB, addr, windowStart)) >= MAX_FAILURES)
    return fail(429, "rate_limited", "Too many tries for this email. Wait 15 minutes, or ask a co-director to reset your password.");
  const user = await db.findLogin(c.env.DB, addr);
  // Same work whether or not the email exists, so timing doesn't reveal who has an account.
  const ok = user ? await verifyPassword(password, user.passwordHash) : (await verifyPassword(password, await dummyHash()), false);
  if (!user || !ok) {
    await db.recordLoginFailure(c.env.DB, addr, windowStart);
    return fail(401, "bad_login", "That email and password don't match.");
  }
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000).toISOString();
  await db.startSession(c.env.DB, user.id, await tokenHash(token), expiresAt, addr);
  return send({ token, expiresAt, mustReset: user.mustReset });
});
/** A hash of a random string, made once per isolate, to verify against when the email is unknown. */
let dummy: Promise<string> | null = null;
const dummyHash = () => (dummy ??= hashPassword(crypto.randomUUID()));

// Everything below needs a session.
admin.use("*", async (c, next) => {
  const token = /^Bearer (.+)$/.exec(c.req.header("authorization") ?? "")?.[1];
  if (!token) return fail(401, "signed_out", "Sign in again.");
  const hash = await tokenHash(token);
  const viewer = await db.viewerForSession(c.env.DB, hash);
  if (!viewer) return fail(401, "signed_out", "Your session ended. Sign in again.");
  const path = c.req.path.replace(/^\/admin/, "");
  if (viewer.mustReset && !["/me", "/setup", "/logout"].includes(path)) return fail(403, "setup_required", "Set your own password first.");
  c.set("viewer", viewer);
  c.set("tokenHash", hash);
  await next();
});

const director = (c: Ctx) => c.get("viewer").role === "director";
const forbidden = () => fail(403, "forbidden", "Only the co-directors can do that.");
const postViewer = (c: Ctx) => {
  const v = c.get("viewer");
  return { userId: v.userId, memberId: v.memberId, memberSlug: v.memberSlug, director: v.role === "director" };
};

admin.post("/logout", async (c) => {
  await db.endSession(c.env.DB, c.get("tokenHash"));
  return send({ ok: true });
});

admin.get("/me", (c) => {
  const { memberId: _memberId, ...viewer } = c.get("viewer");
  return send(viewer);
});

/** First sign-in: replace the shared default password and link a personal email. */
admin.post("/setup", async (c) => {
  const b = await body(c);
  const password = typeof b.password === "string" ? b.password : "";
  const problem = passwordProblem(password, c.env.DEFAULT_PASSWORD);
  if (problem) return fail(400, "invalid", problem, "password");
  const personal = email(b.personalEmail, "personalEmail", true)!;
  if (personal.endsWith("upenn.edu")) return fail(400, "invalid", "Use an email you'll keep after Penn.", "personalEmail");
  await db.setPassword(c.env.DB, c.get("viewer").userId, await hashPassword(password), c.get("tokenHash"), personal);
  return send({ ok: true });
});

admin.post("/password", async (c) => {
  const b = await body(c);
  const current = typeof b.current === "string" ? b.current : "";
  const password = typeof b.password === "string" ? b.password : "";
  const stored = await db.passwordHashFor(c.env.DB, c.get("viewer").userId);
  if (!stored || !(await verifyPassword(current, stored))) return fail(400, "invalid", "Your current password isn't right.", "current");
  const problem = passwordProblem(password, c.env.DEFAULT_PASSWORD);
  if (problem) return fail(400, "invalid", problem, "password");
  await db.setPassword(c.env.DB, c.get("viewer").userId, await hashPassword(password), c.get("tokenHash"));
  return send({ ok: true });
});

// ---- Members ----

admin.get("/members", async (c) => (director(c) ? send({ items: await db.listAdminMembers(c.env.DB) }) : forbidden()));

admin.get("/members/:slug", async (c) => {
  const slugParam = c.req.param("slug");
  if (!director(c) && slugParam !== c.get("viewer").memberSlug) return forbidden();
  const m = await db.getAdminMember(c.env.DB, slugParam);
  if (!m) return fail(404, "not_found", "No one by that link.");
  const { id: _id, ...member } = m;
  return send(member);
});

admin.put("/members/:slug", async (c) => {
  const slugParam = c.req.param("slug");
  const self = slugParam === c.get("viewer").memberSlug;
  if (!director(c) && !self) return forbidden();
  const m = await db.getAdminMember(c.env.DB, slugParam);
  if (!m) return fail(404, "not_found", "No one by that link.");
  const b = await body(c);
  if (!director(c)) {
    await db.updateProfile(c.env.DB, m.id, profileInput(b));
    return send({ ok: true });
  }
  const input = directorInput(b);
  // A director can't demote themselves (there would be no one left to undo it).
  if (self) input.role = "director";
  if (input.pennEmail) {
    const owner = await db.loginEmailOwner(c.env.DB, input.pennEmail);
    if (owner !== null && owner !== m.id) return fail(409, "taken", "Someone else signs in with that email.", "pennEmail");
  }
  const newLogin = input.pennEmail && !m.pennEmail ? await defaultHash(c) : null;
  if (input.pennEmail && !m.pennEmail && !newLogin) return noDefault();
  await db.updateMemberAsDirector(c.env.DB, m.id, input, newLogin);
  return send({ ok: true });
});

const noDefault = () => fail(500, "no_default_password", "The default password isn't configured on the API (DEFAULT_PASSWORD).");
const defaultHash = async (c: Ctx) => (c.env.DEFAULT_PASSWORD ? hashPassword(c.env.DEFAULT_PASSWORD) : null);

admin.post("/members", async (c) => {
  if (!director(c)) return forbidden();
  const input = directorInput(await body(c));
  if (input.pennEmail && (await db.loginEmailOwner(c.env.DB, input.pennEmail)) !== null)
    return fail(409, "taken", "Someone already signs in with that email.", "pennEmail");
  const base =
    input.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ']/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "member";
  let s = base;
  for (let i = 2; await db.memberSlugTaken(c.env.DB, s); i++) s = `${base}-${i}`;
  const hash = input.pennEmail ? await defaultHash(c) : null;
  if (input.pennEmail && !hash) return noDefault();
  await db.createMember(c.env.DB, s, input, hash);
  return send({ slug: s }, 201);
});

admin.post("/members/:slug/photo", async (c) => {
  const slugParam = c.req.param("slug");
  if (!director(c) && slugParam !== c.get("viewer").memberSlug) return forbidden();
  const m = await db.getAdminMember(c.env.DB, slugParam);
  if (!m) return fail(404, "not_found", "No one by that link.");
  const key = await store(c, `members/${m.slug}`);
  await db.setMemberPhoto(c.env.DB, m.id, key);
  return send({ photo: key });
});

admin.post("/members/:slug/reset-password", async (c) => {
  if (!director(c)) return forbidden();
  const hash = await defaultHash(c);
  if (!hash) return noDefault();
  return (await db.resetPassword(c.env.DB, c.req.param("slug"), hash)) ? send({ ok: true }) : fail(404, "not_found", "They don't have a login yet.");
});

// ---- Projects ----

// ---- Confession submissions (directors) ----

const STATUSES = ["pending", "approved", "rejected"] as const;
const isStatus = (v: unknown): v is (typeof STATUSES)[number] => typeof v === "string" && (STATUSES as readonly string[]).includes(v);

admin.get("/confessions", async (c) => {
  if (!director(c)) return forbidden();
  const status = c.req.query("status") ?? "pending";
  if (!isStatus(status)) return fail(400, "invalid", "Unknown status.");
  const [items, counts] = await Promise.all([db.listSubmissions(c.env.DB, status), db.submissionStatusCounts(c.env.DB)]);
  return send({ items, counts });
});

admin.post("/confessions/:id", async (c) => {
  if (!director(c)) return forbidden();
  const id = Number(c.req.param("id"));
  const { status } = await body(c);
  if (!Number.isInteger(id) || !isStatus(status)) return fail(400, "invalid", "Choose approve or reject.");
  return (await db.reviewSubmission(c.env.DB, id, status, c.get("viewer").userId)) ? send({ ok: true }) : fail(404, "not_found", "That confession is gone.");
});

admin.get("/projects", async (c) => send({ items: await db.listAdminProjects(c.env.DB) }));

admin.put("/projects/:slug", async (c) => {
  if (!director(c)) return forbidden();
  const input = projectInput(c.req.param("slug"), await body(c));
  if (!input.slug) return fail(400, "invalid", "The project needs a link name.", "slug");
  await db.upsertProject(c.env.DB, input);
  return send({ ok: true });
});

// ---- Posts ----

const postId = (c: Ctx) => {
  const n = Number(c.req.param("id"));
  if (!Number.isInteger(n) || n <= 0) throw new Invalid("Unknown post.");
  return n;
};

admin.get("/posts", async (c) => send({ items: await db.listAdminPosts(c.env.DB, postViewer(c)) }));

admin.post("/posts", async (c) => {
  const v = c.get("viewer");
  const draft: PostDraft = {
    title: "",
    subtitle: "",
    slug: "",
    summary: "",
    cover: null,
    doc: { type: "doc", content: [{ type: "paragraph" }] },
    seoTitle: "",
    seoDescription: "",
    authors: [v.memberSlug],
  };
  return send({ id: await db.createPost(c.env.DB, postViewer(c), draft) }, 201);
});

admin.get("/posts/:id", async (c) => {
  const p = await db.getAdminPost(c.env.DB, postId(c), postViewer(c));
  return p ? send(p) : fail(404, "not_found", "That post doesn't exist, or it isn't yours to edit.");
});

/** Autosave. */
admin.put("/posts/:id", async (c) => {
  const id = postId(c);
  if (!(await db.getAdminPost(c.env.DB, id, postViewer(c)))) return fail(404, "not_found", "That post doesn't exist, or it isn't yours to edit.");
  const updatedAt = await db.saveDraft(c.env.DB, id, draftInput(await body(c)));
  return send({ updatedAt });
});

admin.post("/posts/:id/publish", async (c) => {
  if (!director(c)) return forbidden();
  const id = postId(c);
  const post = await db.getAdminPost(c.env.DB, id, postViewer(c));
  if (!post) return fail(404, "not_found", "That post doesn't exist.");
  const b = await body(c);
  const draft = draftInput(isObj(b.draft) ? b.draft : (post.draft as unknown as Record<string, unknown>));
  if (!draft.title) return fail(400, "invalid", "Give it a title before publishing.", "title");
  if (!draft.slug) return fail(400, "invalid", "Give it a link before publishing.", "slug");
  const owner = await db.postSlugOwner(c.env.DB, draft.slug);
  if (owner !== null && owner !== id) return fail(409, "taken", "Another article already uses that link.", "slug");
  let at = db.nowIso();
  if (typeof b.at === "string" && b.at) {
    const when = new Date(b.at);
    if (Number.isNaN(when.getTime())) return fail(400, "invalid", "That date isn't valid.", "at");
    if (when.getTime() < Date.now() - 60_000) return fail(400, "invalid", "Pick a time in the future to schedule.", "at");
    at = when.toISOString();
  }
  const authors = await db.memberNames(c.env.DB, draft.authors);
  if (authors.length === 0) return fail(400, "invalid", "Add at least one byline.", "authors");
  const byline =
    authors.length <= 2
      ? authors.map((a) => a.name).join(" and ")
      : `${authors
          .slice(0, -1)
          .map((a) => a.name)
          .join(", ")} and ${authors.at(-1)!.name}`;
  await db.publishPost(c.env.DB, id, draft, at, authors, byline);
  return send({ slug: draft.slug, publishedAt: at });
});

admin.post("/posts/:id/unpublish", async (c) => {
  if (!director(c)) return forbidden();
  await db.unpublishPost(c.env.DB, postId(c));
  return send({ ok: true });
});

admin.post("/posts/:id/discard", async (c) => {
  const id = postId(c);
  const post = await db.getAdminPost(c.env.DB, id, postViewer(c));
  if (!post) return fail(404, "not_found", "That post doesn't exist, or it isn't yours to edit.");
  if (post.status === "draft") return fail(400, "invalid", "A draft has nothing to go back to. Delete it instead.");
  await db.discardDraft(c.env.DB, id);
  return send({ ok: true });
});

admin.delete("/posts/:id", async (c) => {
  const id = postId(c);
  const post = await db.getAdminPost(c.env.DB, id, postViewer(c));
  if (!post) return fail(404, "not_found", "That post doesn't exist, or it isn't yours to edit.");
  if (post.status !== "draft" && !director(c)) return fail(403, "forbidden", "Only the co-directors can delete a published article.");
  await db.deletePost(c.env.DB, id);
  return send({ ok: true });
});

/** Images for articles and projects. */
admin.post("/uploads", async (c) => {
  const kind = c.req.query("kind") === "project" ? "projects" : "posts";
  if (kind === "projects" && !director(c)) return forbidden();
  const now = new Date();
  const key = await store(c, `uploads/${kind}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${crypto.randomUUID().slice(0, 8)}`);
  return send({ key });
});

export default admin;
