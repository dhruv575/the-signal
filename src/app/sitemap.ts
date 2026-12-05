import type { MetadataRoute } from "next";

import { getPeople, getPosts } from "@/lib/api";
import { absolute } from "@/lib/seo";

// Only indexable URLs (seo S11): static sections, every published person, every published article.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [people, posts] = await Promise.all([getPeople(), getPosts()]);
  const pages = [
    "/",
    "/projects",
    "/antiresume",
    "/confessions",
    "/throughmyeyes",
    "/team",
    "/about",
    "/articles/write",
    ...(posts.length > 0 ? ["/articles"] : []),
  ];
  return [
    ...pages.map((p) => ({ url: absolute(p), changeFrequency: "weekly" as const, priority: p === "/" ? 1 : 0.8 })),
    ...people.map((p) => ({ url: absolute(`/antiresume/${p.slug}`), changeFrequency: "yearly" as const, priority: 0.6 })),
    ...posts.map((p) => ({ url: absolute(`/articles/${p.slug}`), lastModified: p.publishedAt, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
