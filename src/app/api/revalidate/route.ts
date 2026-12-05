// On-demand refresh after a content change in D1 (scripts reseed, an editor later):
//   curl -X POST "$SITE/api/revalidate" -H "authorization: Bearer $REVALIDATE_SECRET" -d '{"tags":["people"]}'
// No body refreshes every tag. Disabled (404) until REVALIDATE_SECRET is set on the deployment.
import { revalidateTag } from "next/cache";

const TAGS = ["people", "members", "projects", "confessions", "posts", "photos"];

export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return new Response("Not found", { status: 404 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { tags?: unknown };
  const tags = Array.isArray(body.tags) ? body.tags.filter((t): t is string => typeof t === "string") : TAGS;
  for (const t of tags) revalidateTag(t, "max");
  return Response.json({ revalidated: tags });
}
