---
name: nextjs
description: Next.js 16 App Router rules for this site (Cache Components, 'use cache', Server Components by default, proxy, metadata). Use before adding or changing a route, layout, data read, route handler, proxy.ts, next.config.ts, or anything that decides whether a page is static; and when a build fails with a prerender/"blocking route" error, a page shows stale data, or a status code is wrong.
---

# Next.js (App Router, Cache Components)

This is **Next.js 16** with `cacheComponents` and `partialPrefetching` on. APIs differ from older versions: read the bundled docs in `node_modules/next/dist/docs/` (start at `app/getting-started/caching.md`) before using an API you haven't used here.

## Rules

- **N1 App Router only.** No `next/head`, `next/router`, `next/document`. Head tags come from `metadata` / `generateMetadata`; navigation hooks from `next/navigation`.
- **N2 Real links.** Internal navigation is `<Link href>` (prefetch + client transitions); never `<a href="/...">` or `onClick={() => router.push()}`.
- **N3 Server routes.** `page.tsx`, `layout.tsx`, `not-found.tsx` stay Server Components. Interactivity lives in leaf components in `src/components` with their own `"use client"`; pass them plain data as props.
- **N4 Data reads go through `src/lib/api.ts`.** Each getter is `"use cache"` + `cacheLife(...)` + `cacheTag(...)`. Pages `await` them at the top level so the route prerenders to static HTML. Never fetch in client components or effects.
  - Do: `const people = await getPeople()` in the page. Don't: `useEffect(() => fetch("/api/people"))`.
- **N5 Dynamic routes** export `generateStaticParams` returning every known slug (at least one), `await params` outside any Suspense boundary, and call `notFound()` when the read returns null.
- **N6 Real 404s.** With Cache Components a streamed `notFound()` answers 200 + noindex. Unknown slugs get a true 404 from `src/proxy.ts` (checks `/api/slugs`). A new dynamic section adds its slugs there.
- **N7 Freshness.** Content changes reach the site by `cacheLife` expiry or `POST /api/revalidate` (tags: people, team, projects, confessions, posts, photos). A local `next build` reuses `.next/cache/fetch-cache`; delete it after reseeding D1 to see new data.
- **N8 Request-time APIs** (`cookies`, `headers`, `searchParams`) make a route dynamic. Shareable client state uses the URL through `history.replaceState` plus `useSyncExternalStore` (see `PeopleBrowser`), not `searchParams` in the page.
- **N9 Images** use `<Img>` (next/image); remote hosts are listed in `next.config.ts` `images.remotePatterns` (only the signal-api Worker). Use `preload`/`loading="eager"`, never the deprecated `priority`.
- **N10 Config hygiene.** No secrets in `NEXT_PUBLIC_*`. Server-only env: `SIGNAL_API_URL`, `REVALIDATE_SECRET`.

## Checklist

- [ ] N1 No Pages Router imports
- [ ] N2 Internal links are `<Link>`
- [ ] N3 No `"use client"` on route files
- [ ] N4 Reads via cached, tagged getters in `src/lib/api.ts`
- [ ] N5 `generateStaticParams` + `notFound()` on dynamic routes
- [ ] N6 Unknown slugs return HTTP 404 (proxy), checked with curl
- [ ] N7 New data tags added to the revalidate route
- [ ] N8 No `searchParams`/`cookies` in otherwise static pages
- [ ] N9 Images through `<Img>`, hosts allow-listed
- [ ] N10 No secrets in public env

Lint rules (`app/…`) cite these ids; follow the fix the message gives.

References: `src/lib/api.ts`, `src/proxy.ts`, `src/app/api/revalidate/route.ts`, `next.config.ts`, `node_modules/next/dist/docs/`.
