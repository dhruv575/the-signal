// One builder for every route's metadata (seo S1-S6, S16): unique titles, bounded descriptions,
// absolute canonicals, matching og:url, and the default 1200x630 share card.
import type { Metadata } from "next";

import { SITE } from "./site";

export const OG_DEFAULT = {
  url: "/og.jpg",
  width: 1200,
  height: 630,
  alt: "Signal Society, cut from magazine letters, on a red notebook cover with project stickers",
};
/** The same cover as a seamless 2.7s loop (the cover letters twitching), offered with the default card. scripts/make-og.ts */
export const OG_VIDEO = { url: "/og.mp4", width: 1200, height: 630, type: "video/mp4" };

/** Trim to `max` characters on a word boundary, with an ellipsis. */
export function clip(text: string, max = 160): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).replace(/[\s,.;:]+$/, "")}…`;
}

export const absolute = (path: string) => `${SITE.url}${path === "/" ? "" : path}`;

interface PageMetaInput {
  /** Page title without the site suffix ("Anti-Resume"); the root layout's template appends " | The Signal". */
  title: string;
  description: string;
  path: string;
  image?: { url: string; width?: number; height?: number; alt: string } | null;
  type?: "website" | "article" | "profile";
  /** Thin or private pages: noindex, follow, and no canonical (S6, S9). */
  noindex?: boolean;
  publishedTime?: string;
}

export function pageMeta({ title, description, path, image, type = "website", noindex, publishedTime }: PageMetaInput): Metadata {
  const desc = clip(description || SITE.description);
  const img = image ?? OG_DEFAULT;
  return {
    title,
    description: desc,
    alternates: noindex ? undefined : { canonical: absolute(path) },
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type,
      url: absolute(path),
      siteName: SITE.name,
      locale: SITE.locale,
      title,
      description: desc,
      images: [img],
      // Pages with their own picture (profiles, photo rolls) share that; everything else also offers the cover video.
      ...(image ? {} : { videos: [{ ...OG_VIDEO, url: absolute(OG_VIDEO.url), secureUrl: absolute(OG_VIDEO.url) }] }),
      ...(publishedTime && type === "article" ? { publishedTime } : {}),
    },
    twitter: { card: "summary_large_image", title, description: desc, images: [img.url] },
  };
}

/** Serialize JSON-LD for a <script type="application/ld+json">, escaped so data can't close the tag (S5). */
export function jsonLd(data: Record<string, unknown>): string {
  return JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
}

export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absolute(it.path) })),
  };
}
