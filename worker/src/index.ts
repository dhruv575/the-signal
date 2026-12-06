// signal-api: content API for the Next site (Vercel) plus R2 image serving.
// GET /api/*    JSON from D1, publicly cacheable (no private data is ever selected).
// GET /img/*    objects from R2, immutable (keys are content-addressed by path; replace = new key).
// /admin/*      the signed-in API behind thesign.al/admin (admin.ts): sessions, profiles, projects, posts. Never cached.
import { Hono } from "hono";

import admin, { type AdminEnv } from "./admin";
import { getPerson, getPost, listConfessions, listPeople, listPhotos, listPosts, listProjects, listSlugs, listMembers } from "./db";

type Env = AdminEnv;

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
app.get("/api/posts", async (c) => json({ items: await listPosts(c.env.DB) }));
app.get("/api/posts/:slug", async (c) => {
  const p = await getPost(c.env.DB, c.req.param("slug"));
  return p ? json(p) : json({ error: "not_found" }, 404);
});
app.get("/api/slugs", async (c) => json(await listSlugs(c.env.DB)));
app.get("/api/photos", async (c) => json({ items: await listPhotos(c.env.DB) }));

app.route("/admin", admin);

app.get("/img/*", async (c) => {
  const key = decodeURIComponent(c.req.path.slice("/img/".length));
  if (!key || key.includes("..")) return c.notFound();
  const cache = caches.default;
  const hit = await cache.match(c.req.raw);
  if (hit) return hit;
  const obj = await c.env.BUCKET.get(key);
  if (!obj) return new Response("Not found", { status: 404, headers: { "cache-control": "public, max-age=60" } });
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("etag", obj.httpEtag);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("access-control-allow-origin", "*");
  const res = new Response(obj.body, { headers });
  c.executionCtx.waitUntil(cache.put(c.req.raw, res.clone()));
  return res;
});

app.notFound(() => json({ error: "not_found" }, 404));
app.onError((err) => {
  console.error(err);
  return new Response(JSON.stringify({ error: "server_error" }), { status: 500, headers: { "content-type": "application/json", "cache-control": "no-store" } });
});

export default app;
