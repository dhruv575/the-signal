// signal-api: content API for the Next site (Vercel) plus R2 image serving.
// GET /api/*    JSON from D1, publicly cacheable (no private data is ever selected).
// GET /img/*    objects from R2, immutable (keys are content-addressed by path; replace = new key).
// POST /api/confessions  a confession from the site's form: screened (moderation.ts), rate-limited, queued for review.
// /admin/*      the signed-in API behind thesign.al/admin (admin.ts): sessions, profiles, projects, posts. Never cached.
import { Hono } from "hono";

import admin, { type AdminEnv } from "./admin";
import {
  addSubmission,
  getPerson,
  getPost,
  listConfessions,
  listPeople,
  listPhotos,
  listPosts,
  listProjects,
  listSlugs,
  listMembers,
  submissionCounts,
  submissionExists,
} from "./db";
import { screenConfession } from "./moderation";

type Env = { Bindings: AdminEnv["Bindings"] & { SUBMIT_SALT?: string } };

/** The site's own pages may post confessions from the browser; nobody else. */
const FORM_ORIGINS = new Set(["https://www.thesign.al", "https://thesign.al", "http://localhost:3000", "http://localhost:3100"]);
const PER_DAY = 3;
const MAX_PENDING = 500;

const app = new Hono<Env>();

/** Edge + browser caching for API JSON: fresh for 5 min, served stale for a day while revalidating. */
const API_CACHE = "public, max-age=60, s-maxage=300, stale-while-revalidate=86400";
const json = <T>(data: T, status: 200 | 404 = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": status === 200 ? API_CACHE : "public, max-age=60" },
  });

app.get("/health", () => json({ status: "OK" }));

app.get("/api/people", async (c) => json({ items: await listPeople(c.env.DB) }));
app.get("/api/people/:slug", async (c) => {
  const p = await getPerson(c.env.DB, c.req.param("slug"));
  return p ? json(p) : json({ error: "not_found" }, 404);
});
app.get("/api/members", async (c) => json({ items: await listMembers(c.env.DB) }));
app.get("/api/projects", async (c) => json({ items: await listProjects(c.env.DB) }));
app.get("/api/confessions", async (c) => json({ items: await listConfessions(c.env.DB) }));
const formHeaders = (origin: string | undefined): Record<string, string> =>
  origin && FORM_ORIGINS.has(origin)
    ? { "access-control-allow-origin": origin, "access-control-allow-methods": "POST", "access-control-allow-headers": "content-type", vary: "origin" }
    : {};
const reply = (origin: string | undefined, data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...formHeaders(origin) },
  });

app.options("/api/confessions", (c) => new Response(null, { status: 204, headers: formHeaders(c.req.header("origin")) }));
app.post("/api/confessions", async (c) => {
  const origin = c.req.header("origin");
  if (!origin || !FORM_ORIGINS.has(origin)) return reply(origin, { error: "forbidden", message: "Send confessions from thesign.al." }, 403);
  if (!c.env.SUBMIT_SALT) return reply(origin, { error: "unavailable", message: "Confessions are closed for a moment. Try again later." }, 503);
  const body = (await c.req.json().catch(() => null)) as { body?: unknown; website?: unknown } | null;
  if (!body) return reply(origin, { error: "invalid", message: "Write something first." }, 400);
  // The hidden "website" field is only ever filled in by bots: thank them and drop it.
  if (typeof body.website === "string" && body.website.trim()) return reply(origin, { ok: true });
  const verdict = screenConfession(body.body);
  if (!verdict.ok) return reply(origin, { error: "invalid", message: verdict.message }, 400);

  // Who sent it, only as far as rate limiting needs: a salted hash of the address that changes every day.
  const ip = c.req.header("cf-connecting-ip") ?? "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${c.env.SUBMIT_SALT}|${day}|${ip}`));
  const clientHash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");

  const counts = await submissionCounts(c.env.DB, clientHash);
  if (counts.mine >= PER_DAY) return reply(origin, { error: "limit", message: "That's a lot of confessing for one day. Come back tomorrow." }, 429);
  if (counts.pending >= MAX_PENDING)
    return reply(origin, { error: "busy", message: "The wall is full of notes waiting to be read. Try again in a few days." }, 503);
  if (!(await submissionExists(c.env.DB, verdict.body))) await addSubmission(c.env.DB, verdict.body, verdict.flags, clientHash);
  return reply(origin, { ok: true });
});

app.get("/api/posts", async (c) => json({ items: await listPosts(c.env.DB) }));
app.get("/api/posts/:slug", async (c) => {
  const p = await getPost(c.env.DB, c.req.param("slug"));
  return p ? json(p) : json({ error: "not_found" }, 404);
});
app.get("/api/slugs", async (c) => json(await listSlugs(c.env.DB)));
app.get("/api/photos", async (c) => json({ items: await listPhotos(c.env.DB) }));

app.route("/admin", admin);

function objectHeaders(obj: R2Object): Headers {
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("etag", obj.httpEtag);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("access-control-allow-origin", "*");
  headers.set("accept-ranges", "bytes");
  return headers;
}

app.get("/img/*", async (c) => {
  const key = decodeURIComponent(c.req.path.slice("/img/".length));
  if (!key || key.includes("..")) return c.notFound();
  // Videos are read in byte ranges (Safari won't play one otherwise): answer those straight from R2, uncached.
  const range = c.req.header("range");
  if (range) {
    const obj = await c.env.BUCKET.get(key, { range: c.req.raw.headers });
    if (!obj) return new Response("Not found", { status: 404, headers: { "cache-control": "public, max-age=60" } });
    const headers = objectHeaders(obj);
    const r = obj.range as { offset?: number; length?: number; suffix?: number } | undefined;
    const length = r?.length ?? (r?.suffix !== undefined ? r.suffix : obj.size - (r?.offset ?? 0));
    const offset = r?.offset ?? (r?.suffix !== undefined ? obj.size - r.suffix : 0);
    headers.set("content-range", `bytes ${offset}-${offset + length - 1}/${obj.size}`);
    headers.set("content-length", String(length));
    return new Response(obj.body, { status: 206, headers });
  }
  const cache = caches.default;
  const hit = await cache.match(c.req.raw);
  if (hit) return hit;
  const obj = await c.env.BUCKET.get(key);
  if (!obj) return new Response("Not found", { status: 404, headers: { "cache-control": "public, max-age=60" } });
  const res = new Response(obj.body, { headers: objectHeaders(obj) });
  c.executionCtx.waitUntil(cache.put(c.req.raw, res.clone()));
  return res;
});

app.notFound(() => json({ error: "not_found" }, 404));
app.onError((err) => {
  console.error(err);
  return new Response(JSON.stringify({ error: "server_error" }), { status: 500, headers: { "content-type": "application/json", "cache-control": "no-store" } });
});

export default app;
