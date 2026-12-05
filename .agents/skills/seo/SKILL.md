---
name: seo
description: Search, social and AI-crawler rules for the site (Next.js metadata API, prerendered pages on Vercel). Use when adding or changing a public route, page title or copy, slugs/URLs, robots/sitemap/llms.txt, structured data or share images; and when a page shows the wrong title or preview, is missing from search, or a missing page answers 200.
---

# SEO

Crawlers get correct tags in the **first HTML response**: every route exports `metadata` or `generateMetadata` built with `pageMeta()` (`src/lib/seo.ts`), and pages are prerendered, so title, description, canonical, OG/Twitter tags and JSON-LD are in the static HTML.

## Rules

- **Head tags.** Every public route uses `pageMeta({ title, description, path, image?, type?, noindex? })`. Titles are unique: the page part plus the layout template (`<thing> | <context> | The Signal`). Descriptions 50–160 chars from real data, clipped by `clip()`, with a non-empty fallback.
- **Canonicals.** One absolute canonical per page from `SITE.url` (`NEXT_PUBLIC_SITE_URL`); `og:url` matches; none on noindex pages. Slugs are stable; a renamed person keeps the old slug or gets a redirect.
- **Indexability.** Unknown slugs return a real HTTP 404 + noindex (`src/proxy.ts`, `nextjs` N6). Thin pages are `noindex, follow` (the Articles index while it is empty). Unpublished content is never served.
- **Sitemap and robots.** `src/app/sitemap.ts` lists only indexable URLs (sections, published people, published articles). `robots.ts` allows public pages (AI crawlers included), disallows `/api/` and `/_next/`, and names the absolute sitemap. `/llms.txt` describes the site.
- **Structured data** matches the page: Organization (layout), ProfilePage/Person (Anti-Resume entries), BlogPosting (articles), BreadcrumbList. Serialize with `jsonLd()` (escapes `<`).
- **Social cards.** Default `public/og.jpg` 1200×630 JPEG with alt; profile photos and article covers when present; `summary_large_image`; never SVG or favicon.
- **Privacy.** No private data in any page or SEO surface: submission emails are never stored; only `publicEmail` is shown.
- **Internal links.** Real `<a href>` (via `<Link>`) in server HTML; external links `rel="noopener noreferrer"`.

## Checklist

- [ ] S1 Every public route has title, description, robots and canonical in the initial HTML
- [ ] S2 Titles and descriptions unique, data-driven, length-bounded, never empty
- [ ] S3 One `h1` and real text in the server HTML
- [ ] S4 Titles only via route metadata (no `document.title`)
- [ ] S5 Injected values escaped (JSON-LD via `jsonLd()`)
- [ ] S6 Absolute canonical; `og:url` equals canonical; none on noindex pages
- [ ] S8 Missing entities return HTTP 404 + noindex; unknown paths are 404
- [ ] S9 Thin pages are `noindex, follow`
- [ ] S11 Sitemap contains only indexable URLs
- [ ] S13 robots.txt allows public pages, blocks `/api/`, has an absolute Sitemap
- [ ] S14 llms.txt present
- [ ] S15 JSON-LD types match pages
- [ ] S16 OG image 1200×630 JPEG default; real photos otherwise; alt text
- [ ] S17 No private data in any SEO surface
- [ ] S18 Internal links in server HTML; external links carry `rel="noopener noreferrer"`
- [ ] S19 e2e covers head tags, 404s, robots and sitemap (`e2e/seo.spec.ts`)

Lint rules (`app/…`) and e2e specs cite these ids; follow the fix the message gives.

References: `src/lib/seo.ts`, `src/lib/site.ts`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/llms.txt/route.ts`, `src/proxy.ts`.
