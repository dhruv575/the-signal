---
name: web-responsiveness
description: Perceived performance and responsiveness rules for the site. Use when adding or changing a page, a loading state, data reads, links, images, client components, or layout; and when a screen pops, jumps, shows a blank or spinner-only state, feels slow to navigate, or the build output grows.
---

# Web responsiveness

Feedback on input within 100 ms, useful content in the first HTML, a page that settles without jumping. Inspect the whole loading sequence, not the final screenshot.

## Rules

- **Content is in the first response.** Routes prerender to static HTML from cached reads (`nextjs` N4); there is no client-side data fetching. A loading state (`loading.tsx` or a Suspense fallback) appears only for request-time work, and is built from the real component's geometry with `SkeletonBlock`, static (no pulse), inside one `LoadingRegion`.
  - Don't: `<div className="h-4 animate-pulse bg-gray-200" />`, `if (loading) return <p>Loading…</p>`.
- **Navigation.** `<Link>` everywhere (prefetches in the viewport and on hover); Back restores scroll natively. Filters and tabs switch locally with no request and counts that never change (`PeopleBrowser`, `PhotoRolls`).
- **Layout stability.** Every image reserves its box (`Img` with `fill` inside an `aspect-*` box, or width/height); only the LCP image sets `lcp` (preload + eager); others are lazy. Self-hosted Alegreya Sans and Special Elite with swap and metric fallbacks. Nothing changes height by scroll position. Metadata rows: `min-w-0 truncate` on flexible parts, `shrink-0` on dates.
- **JavaScript cost.** Client components are leaves; the hero animation, menu and viewers are small and self-contained; no animation libraries in shared chrome. Per-frame work writes to the DOM directly, never per-frame React state.
- **Mobile.** 44px targets, safe-area insets, checked at 390px, reduced-motion end states. Lighthouse mobile CLS < 0.1, TBT < 200 ms.

## Checklist

- [ ] R1 Loading states (if any) are skeletons of the real layout; no text-only or pulse loaders
- [ ] R2 Skeletons are static with one `role=status` region
- [ ] R5 No fetching in effects or client components
- [ ] R8 Internal links are `<Link>` (prefetch); no `onClick` navigation
- [ ] R11 Media reserve their box; non-LCP images lazy; the LCP image preloaded
- [ ] R12 Fonts self-hosted with swap; no layout shift from font load
- [ ] R13 Metadata rows don't wrap awkwardly at 390px
- [ ] R14 Lazy factories at module scope
- [ ] R17 Touch targets ≥ 44px on phones
- [ ] R19 Reduced motion honored everywhere
- [ ] R20 Lighthouse mobile CLS < 0.1 and TBT < 200 ms on Home and a profile
- [ ] R22 Switching filters fires no request and never blanks counts (e2e)

Lint rules (`app/…`) and e2e specs cite these ids; follow the fix the message gives.

References: `src/ui/image.tsx`, `src/ui/feedback.tsx`, `src/app/fonts.ts`, `e2e/`.
