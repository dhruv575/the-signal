// Real 404s for unknown Anti-Resume people, articles and project pages (seo S8). With Cache Components a page that calls
// notFound() after the shell has streamed still answers 200, so the slug is checked here, before rendering.
// The slug list is tiny and held per instance for five minutes; if the API is unreachable we let the page decide.
import { type NextRequest, NextResponse } from "next/server";

const API = (process.env.SIGNAL_API_URL ?? "https://signal-api.dhruv575.workers.dev").replace(/\/$/, "");
const TTL = 5 * 60 * 1000;
let cache: { at: number; people: Set<string>; posts: Set<string>; projects: Set<string> } | null = null;

async function slugs() {
  if (cache && Date.now() - cache.at < TTL) return cache;
  const res = await fetch(`${API}/api/slugs`, { signal: AbortSignal.timeout(1500) });
  if (!res.ok) throw new Error(`slugs: HTTP ${res.status}`);
  const data = (await res.json()) as { people: string[]; posts: string[]; projects?: string[] };
  cache = { at: Date.now(), people: new Set(data.people), posts: new Set(data.posts), projects: new Set(data.projects ?? []) };
  return cache;
}

export async function proxy(req: NextRequest) {
  const [, section, slug] = req.nextUrl.pathname.split("/");
  if (!slug || (section === "articles" && slug === "write")) return NextResponse.next();
  try {
    const s = await slugs();
    const known = (section === "antiresume" ? s.people : section === "projects" ? s.projects : s.posts).has(slug);
    if (known) return NextResponse.next();
  } catch {
    return NextResponse.next();
  }
  // Rewrite to a path with no route: Next renders app/not-found.tsx with a 404 status.
  return NextResponse.rewrite(new URL("/_missing", req.url), { status: 404 });
}

export const config = {
  matcher: ["/antiresume/:slug", "/articles/:slug", "/projects/:slug"],
};
